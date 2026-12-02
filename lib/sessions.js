const {
  default: makeWASocket,
  useMultiFileAuthState,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore,
  Browsers,
  DisconnectReason,
} = require("@whiskeysockets/baileys");
const pino = require("pino");
const QRCode = require("qrcode");
const fs = require("fs");
const path = require("path");
const config = require("../config");
const neon = require("./neonAuth");
const { handleMessage } = require("./handler");
const auto = require("./auto");
const stats = require("./stats");
const store = require("./store");
const SimpleCache = require("./cache");
const msgStore = require("./msgstore");
const receipts = require("./receipts");
const contacts = require("./contacts");
const polls = require("./polls");
const { cachedMeta, invalidateMeta } = require("./utils");
const renderBio = require("./bio");
const alerts = require("./alerts");
const audit = require("./audit");
const startup = require("./startup");
const lock = require("./lock");
const crypto = require("crypto");

const INSTANCE = crypto.randomUUID(); // identifies this running copy of the bot
const LOCK_RETRY_MS = parseInt(process.env.LOCK_RETRY_MS || "20000", 10);

const PAIR_TIMEOUT_MS = 3 * 60 * 1000;
const sessions = new Map(); // number -> entry
let pool = null;

const localDir = (id) => path.join(config.dataDir, "sessions", id);
const backendFor = (id) => neon.createBackend(pool, `${config.authPrefix}:${id}`);

function configure(p) {
  pool = p;
}

function getAuth(id) {
  return pool ? backendFor(id).useAuthState() : useMultiFileAuthState(localDir(id));
}

async function clearAuth(id) {
  try {
    if (pool) await backendFor(id).clear();
    else fs.rmSync(localDir(id), { recursive: true, force: true });
  } catch (e) {
    console.error(`[session ${id}] clear failed:`, e.message);
  }
}

async function listLinked() {
  if (pool) return neon.listLinked(pool, config.authPrefix);
  const root = path.join(config.dataDir, "sessions");
  if (!fs.existsSync(root)) return [];
  return fs.readdirSync(root).filter((id) => {
    try {
      const c = JSON.parse(fs.readFileSync(path.join(root, id, "creds.json"), "utf8"));
      return /^\d+$/.test(id) && (c.registered === true || !!c.me?.id);
    } catch {
      return false;
    }
  });
}

function schedule(entry, ms) {
  if (entry.stopped || entry.reconnectTimer) return;
  entry.reconnectTimer = setTimeout(() => {
    entry.reconnectTimer = null;
    connect(entry).catch((e) => {
      console.error(`[session ${entry.id}]`, e.message);
      schedule(entry, 5000);
    });
  }, ms);
}

async function renewLock(entry) {
  if (entry.stopped) return;
  try {
    if (await lock.acquire(pool, config.authPrefix, entry.id, INSTANCE)) return;
  } catch {
    return; // a database hiccup must not drop a working connection
  }
  console.error(`[session ${entry.id}] another copy of the bot took over this number. Stepping aside.`);
  entry.gen++;
  try {
    entry.sock?.end(undefined);
  } catch {}
  entry.status = "waiting";
  schedule(entry, LOCK_RETRY_MS);
}

async function connect(entry) {
  if (entry.stopped) return;
  const { id } = entry;

  // Only one running copy of the bot may use a number (matters when copies share one database)
  if (pool) {
    let held = true;
    try {
      held = await lock.acquire(pool, config.authPrefix, id, INSTANCE);
    } catch (e) {
      console.error(`[session ${id}] lock check failed (continuing): ${e.message}`);
    }
    if (!held) {
      entry.status = "waiting";
      if (!entry.waitLogged) {
        entry.waitLogged = true;
        console.log(`[session ${id}] another copy of the bot is using this number. Waiting for it to stop...`);
      }
      return schedule(entry, LOCK_RETRY_MS);
    }
    entry.waitLogged = false;
    if (!entry.lockTimer) entry.lockTimer = setInterval(() => renewLock(entry), 15000);
  }

  // never leave two live sockets for one number
  const gen = ++entry.gen;
  try {
    entry.sock?.end(undefined);
  } catch {}

  const { state, saveCreds } = await getAuth(id);
  if (gen !== entry.gen || entry.stopped) return;
  const { version } = await fetchLatestBaileysVersion();

  const logger = pino({ level: "silent" });
  const sock = makeWASocket({
    version,
    logger,
    // keys cached in memory: far fewer database reads
    auth: { creds: state.creds, keys: makeCacheableSignalKeyStore(state.keys, logger) },
    browser: Browsers.ubuntu("Chrome"),
    printQRInTerminal: false,
    syncFullHistory: false,
    markOnlineOnConnect: false,
    msgRetryCounterCache: entry.retryCache,
    getMessage: async (key) => msgStore.get(key),
    cachedGroupMetadata: async (jid) => cachedMeta(jid),
  });
  entry.sock = sock;

  // Pairing code: ask once the socket is ready (first "qr" event), with a fallback timer and retries
  entry.codeBusy = false;
  const needsCode = () =>
    !!entry.codePromise && !entry.code && !sock.authState.creds.registered && !sock.authState.creds.me;
  const requestCode = async (attempt = 1) => {
    if (!needsCode() || entry.stopped || entry.sock !== sock || entry.codeBusy) return;
    entry.codeBusy = true;
    try {
      const code = await sock.requestPairingCode(id);
      entry.code = code;
      console.log(`[STACY XMD] Pairing code for ${id}: ${code}`);
      entry.resolveCode(code);
    } catch (e) {
      console.error(`[session ${id}] pairing code attempt ${attempt} failed: ${e.message}`);
      entry.codeBusy = false;
      if (attempt < 3) return void setTimeout(() => requestCode(attempt + 1), 2500);
      entry.rejectCode(e);
      return;
    }
    entry.codeBusy = false;
  };
  if (entry.codePromise) setTimeout(() => requestCode(), 6000);

  sock.ev.on("creds.update", () => {
    Promise.resolve(saveCreds()).catch((e) => console.error(`[session ${id}] saving login failed:`, e.message));
  });

  sock.ev.on("connection.update", async ({ connection, lastDisconnect, qr }) => {
    if (entry.stopped || gen !== entry.gen) return; // ignore events from an old socket
    if (qr && entry.qrMode) entry.qr = qr;
    if (qr && entry.codePromise) requestCode();
    if (connection === "open") {
      entry.status = "linked";
      entry.since = Date.now();
      entry.openedAt = Date.now();
      entry.failures = 0;
      if (!entry.welcomed) {
        entry.welcomed = true;
        const kind = entry.welcomeKind || (entry.codePromise || entry.qrMode ? "paired" : "restarted");
        setTimeout(() => {
          if (entry.stopped || entry.status !== "linked" || !entry.sock) return;
          startup.send(entry.sock, id, kind).catch((e) => console.error(`[session ${id}] startup message failed:`, e.message));
        }, 4000);
      }
      if ((entry.codePromise || entry.qrMode) && !entry.auditedLink) {
        entry.auditedLink = true;
        audit.record("system", "number linked", id);
      }
      if (!entry.bioTimer) {
        entry.bioTimer = setInterval(() => {
          const t = store.getIn("autobio", id, null);
          if (t && entry.status === "linked") entry.sock?.updateProfileStatus(renderBio(t)).catch(() => {});
        }, 10 * 60 * 1000);
      }
      if (!entry.presenceTimer) {
        entry.presenceTimer = setInterval(() => {
          if (entry.status === "linked" && store.getIn("alwaysonline", id, false)) {
            entry.sock?.sendPresenceUpdate("available").catch(() => {});
          }
        }, 25000);
      }
      entry.qr = null;
      clearTimeout(entry.timer);
      console.log(`[STACY XMD] ${id} connected.`);
    }
    if (connection === "close") {
      const code = lastDisconnect?.error?.output?.statusCode;
      console.log(`[session ${id}] connection closed (${code ?? "no code"}): ${lastDisconnect?.error?.message || "unknown"}`);
      if (code === DisconnectReason.loggedOut) {
        console.log(`[STACY XMD] ${id} logged out. Removing login.`);
        if (!entry.codePromise && !entry.qrMode) {
          alerts.alert(`out:${id}`, `Number ${id} was logged out of WhatsApp. It must be paired again.`);
          audit.record("system", "logged out", id);
        }
        await stopSession(id, { clear: true });
        return;
      }
      if (entry.openedAt && Date.now() - entry.openedAt > 60000) entry.conflicts = 0; // it was stable for a while
      entry.openedAt = null;

      // 440: another connection is using this login. Reconnecting at once only starts a fight, so back off.
      if (code === DisconnectReason.connectionReplaced) {
        entry.conflicts++;
        entry.status = "conflict";
        const wait = Math.min(300000, 30000 * 2 ** (entry.conflicts - 1));
        console.log(`[session ${id}] another connection is using this number (conflict #${entry.conflicts}). Retrying in ${Math.round(wait / 1000)}s.`);
        if (entry.conflicts === 3 && !entry.codePromise && !entry.qrMode) {
          alerts.alert(`conflict:${id}`, `Number ${id} keeps being kicked off by another connection. Another copy of the bot (or another service using this same login) is running. Stop the extra copy.`);
        }
        return schedule(entry, wait);
      }

      entry.status = "connecting";
      entry.failures++;
      if (entry.failures === 6 && !entry.codePromise && !entry.qrMode) {
        alerts.alert(`flap:${id}`, `Number ${id} keeps disconnecting (${code ?? "no code"}: ${lastDisconnect?.error?.message || "unknown"}).`);
      }
      schedule(entry, code === DisconnectReason.restartRequired ? 500 : 2000);
    }
  });

  sock.ev.on("messages.upsert", async ({ messages, type }) => {
    const ctx = { sessionId: id, ownerNumber: id };
    for (const m of messages) {
      msgStore.add(m);
      const from = m.key.remoteJid || "";
      if (!m.key.fromMe && from.endsWith("@s.whatsapp.net")) contacts.track(id, from);
    }
    if (type !== "notify") return;
    for (const m of messages) {
      try {
        stats.message(id);
        if (await auto.handle(sock, m, ctx)) continue;
        await handleMessage(sock, m, ctx);
      } catch (e) {
        console.error(`[session ${id}] message error:`, e.message);
      }
    }
  });

  sock.ev.on("group-participants.update", (ev) => {
    auto.onParticipants(sock, ev).catch((e) => console.error("[welcome]", e.message));
  });

  sock.ev.on("groups.update", (ups) => {
    for (const u of ups) if (u.id) invalidateMeta(u.id);
  });

  sock.ev.on("call", (calls) => {
    auto.onCall(sock, calls, { sessionId: id }).catch((e) => console.error("[anticall]", e.message));
  });

  sock.ev.on("message-receipt.update", (updates) => receipts.record(updates));

  sock.ev.on("contacts.upsert", (list) => {
    for (const c of list) contacts.track(id, c.id);
  });

  // Poll votes
  sock.ev.on("messages.update", (updates) => {
    for (const { key, update } of updates) {
      if (update?.pollUpdates && polls.tracked(key.id)) polls.addUpdates(key.id, update.pollUpdates);
    }
  });
}

function startSession(id, { pairing = false, timeout = true, qr = false, welcome = null } = {}) {
  const existing = sessions.get(id);
  if (existing) return existing;

  const entry = {
    id,
    sock: null,
    status: "connecting",
    code: null,
    stopped: false,
    timer: null,
    codeRequested: false,
    since: null,
    welcomeKind: welcome,
    gen: 0,
    conflicts: 0,
    openedAt: null,
    reconnectTimer: null,
    lockTimer: null,
    failures: 0,
    retryCache: new SimpleCache(),
    presenceTimer: null,
    bioTimer: null,
    qrMode: qr,
    qr: null,
    qrSrc: null,
    qrImg: null,
  };
  if (pairing) {
    entry.codePromise = new Promise((resolve, reject) => {
      entry.resolveCode = resolve;
      entry.rejectCode = reject;
    });
    entry.codePromise.catch(() => {});
  }
  if ((pairing || qr) && timeout) {
    entry.timer = setTimeout(() => stopSession(id, { clear: true }), PAIR_TIMEOUT_MS);
  }
  sessions.set(id, entry);
  connect(entry).catch((e) => {
    console.error(`[session ${id}] failed to start:`, e.message);
    entry.rejectCode?.(e);
  });
  return entry;
}

async function stopSession(id, { clear = false } = {}) {
  const entry = sessions.get(id);
  if (entry) {
    entry.stopped = true;
    clearTimeout(entry.timer);
    clearInterval(entry.presenceTimer);
    clearInterval(entry.bioTimer);
    clearInterval(entry.lockTimer);
    clearTimeout(entry.reconnectTimer);
    if (pool) lock.release(pool, config.authPrefix, id, INSTANCE).catch(() => {});
    entry.rejectCode?.(new Error("stopped"));
    try {
      entry.sock?.end(undefined);
    } catch {}
    sessions.delete(id);
  }
  if (clear) await clearAuth(id);
}

// Start a pairing and return the code to show the person
async function pair(id, mode = "code") {
  const existing = sessions.get(id);
  if (existing?.status === "linked") return { status: "linked" };

  if ((await listLinked()).includes(id)) {
    startSession(id);
    return { status: "linked" };
  }

  if (existing) await stopSession(id, { clear: true });
  else await clearAuth(id); // drop leftovers from an unfinished attempt

  if (sessions.size >= config.maxSessions) throw new Error("FULL");

  if (mode === "qr") {
    const entry = startSession(id, { qr: true });
    return { status: "pending", mode: "qr", qr: await waitForQr(entry) };
  }

  const entry = startSession(id, { pairing: true });
  try {
    const code = await Promise.race([
      entry.codePromise,
      new Promise((_, rej) => setTimeout(() => rej(new Error("No answer from WhatsApp (timeout)")), 30000)),
    ]);
    return { status: "pending", mode: "code", code };
  } catch (e) {
    await stopSession(id, { clear: true });
    throw e;
  }
}

// Turn the current QR string into an image the web page can show
async function qrImage(entry) {
  if (!entry.qr) return entry.qrImg;
  if (entry.qrSrc !== entry.qr) {
    entry.qrImg = await QRCode.toDataURL(entry.qr, { margin: 2, width: 320 });
    entry.qrSrc = entry.qr;
  }
  return entry.qrImg;
}

async function waitForQr(entry) {
  for (let i = 0; i < 50; i++) {
    if (entry.stopped) break;
    if (entry.qr) return qrImage(entry);
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("TIMEOUT");
}

async function info(id) {
  const e = sessions.get(id);
  if (!e) return { status: "none" };
  if (e.status === "linked") return { status: "linked" };
  return { status: "pending", qr: e.qrMode ? await qrImage(e) : undefined };
}

function status(id) {
  const e = sessions.get(id);
  if (!e) return "none";
  return e.status === "linked" ? "linked" : "pending";
}

async function unlink(id) {
  const e = sessions.get(id);
  if (e?.sock && e.status === "linked") {
    try {
      await e.sock.logout();
    } catch {}
  }
  await stopSession(id, { clear: true });
}

// Reset the end-to-end encryption sessions of a linked number (keeps the login) and reconnect.
// Fixes messages that show "Waiting for this message" and "Bad MAC" errors.
async function repair(id) {
  if (!(await listLinked()).includes(id)) throw new Error("That number is not linked.");
  await stopSession(id);
  let removed = 0;
  if (pool) {
    removed = await neon.clearSignalSessions(pool, config.authPrefix, id);
  } else {
    const dir = localDir(id);
    if (fs.existsSync(dir)) {
      for (const f of fs.readdirSync(dir)) {
        if (f.startsWith("session-") || f.startsWith("sender-key-")) {
          fs.rmSync(path.join(dir, f), { force: true });
          removed++;
        }
      }
    }
  }
  audit.record("system", "encryption sessions reset", `${id} (${removed} records)`);
  startSession(id, { welcome: "repaired" });
  return removed;
}

const state = (id) => sessions.get(id)?.status || "offline";
const releaseLocks = () => (pool ? lock.releaseAll(pool, config.authPrefix, INSTANCE) : Promise.resolve());

async function restart(id) {
  if (!(await listLinked()).includes(id)) return false;
  await stopSession(id);
  startSession(id);
  return true;
}

// Socket of a running, linked session (used by the scheduler and M-Pesa callbacks)
function sock(id) {
  const e = sessions.get(id);
  return e && e.status === "linked" ? e.sock : null;
}

module.exports = {
  configure,
  repair,
  state,
  releaseLocks,
  restart,
  sock,
  listLinked,
  startSession,
  stopSession,
  pair,
  status,
  info,
  unlink,
  has: (id) => sessions.has(id),
};
