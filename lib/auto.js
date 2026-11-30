const store = require("./store");
const greeting = require("./greeting");
const { digits, unwrap, getText, getMeta, invalidateMeta } = require("./utils");

const cache = new Map(); // deleted-message cache
const awayReplied = new Map();
const shown = new Map();
const shop = require("./shop");

const isDm = (jid) =>
  !jid.endsWith("@g.us") && !jid.endsWith("@broadcast") && !jid.endsWith("@newsletter");

function remember(key, m) {
  cache.set(key, { m, t: Date.now() });
  if (cache.size > 1000) {
    const cutoff = Date.now() - 2 * 3600e3;
    for (const [k, v] of cache) {
      if (v.t < cutoff || cache.size > 1000) cache.delete(k);
      else break;
    }
  }
}

// Returns true when the message was fully handled here
async function handle(sock, m, { sessionId }) {
  const jid = m.key.remoteJid;
  if (!jid) return true;

  // Status updates: auto view / like
  if (jid === "status@broadcast") {
    if (m.key.fromMe) return true;
    if (store.getIn("autoview", sessionId, false)) {
      await sock.readMessages([m.key]).catch(() => {});
    }
    if (store.getIn("autolike", sessionId, false) && m.key.participant) {
      const me = `${digits(sock.user?.id)}@s.whatsapp.net`;
      await sock
        .sendMessage(
          jid,
          { react: { text: "💚", key: m.key } },
          { statusJidList: [m.key.participant, me] }
        )
        .catch(() => {});
    }
    return true;
  }

  const msg = unwrap(m.message);

  // Anti-delete: someone deleted a message, send the original to the account owner
  const pm = msg.protocolMessage;
  if (pm && (pm.type === 0 || pm.type === "REVOKE") && pm.key) {
    if (!store.getIn("antidelete", sessionId, false)) return true;
    const orig = cache.get(`${sessionId}|${pm.key.remoteJid}|${pm.key.id}`);
    if (!orig || orig.m.key.fromMe) return true;

    const ownerJid = `${sessionId}@s.whatsapp.net`;
    const who = orig.m.key.participant || orig.m.key.remoteJid;
    let where = "a private chat";
    if (pm.key.remoteJid.endsWith("@g.us")) {
      where = await getMeta(sock, pm.key.remoteJid).then((x) => `group "${x.subject}"`).catch(() => "a group");
    }
    const text = getText(orig.m);
    await sock
      .sendMessage(ownerJid, {
        text: `🗑️ Deleted message\nFrom: @${digits(who)}\nIn: ${where}${text ? `\n\n${text}` : "\n(media below)"}`,
        mentions: [who],
      })
      .catch(() => {});
    if (!text) await sock.sendMessage(ownerJid, { forward: orig.m }).catch(() => {});
    return true;
  }

  if (!m.message) return true;

  // Auto typing / recording indicator when a message arrives
  const mode = store.getIn("autorecord", sessionId, false) ? "recording" : store.getIn("autotype", sessionId, false) ? "composing" : null;
  if (mode && !m.key.fromMe && Date.now() - (shown.get(jid) || 0) > 8000) {
    shown.set(jid, Date.now());
    sock.sendPresenceUpdate(mode, jid).catch(() => {});
    setTimeout(() => sock.sendPresenceUpdate("paused", jid).catch(() => {}), 4000);
  }

  // Auto-read incoming messages
  if (store.getIn("autoread", sessionId, false) && !m.key.fromMe) {
    sock.readMessages([m.key]).catch(() => {});
  }

  // Catalog orders from customers: tell the account owner
  if (msg.orderMessage && !m.key.fromMe) {
    await notifyOrder(sock, m, msg.orderMessage, sessionId);
  }

  // Shop: customers can order with plain messages (menu, item numbers, PAY)
  if (!m.key.fromMe && (await shop.handle(sock, m, { sessionId, jid, text: getText(m) }))) return true;

  // PM permit: strangers get warnings in private chats, then are blocked
  if (isDm(jid) && store.getIn("pmpermit", sessionId, false)) {
    const num = digits(jid);
    const approved = store.getIn("pmapproved", sessionId, []);
    if (m.key.fromMe) {
      if (!approved.includes(num)) store.setIn("pmapproved", sessionId, [...approved, num]);
    } else if (num !== sessionId && !approved.includes(num)) {
      const key = `${sessionId}|${num}`;
      const n = store.getIn("pmwarn", key, 0) + 1;
      const max = store.getIn("pmmax", sessionId, 3);
      if (n > max) {
        await sock.updateBlockStatus(jid, "block").catch(() => {});
        store.setIn("pmwarn", key, undefined);
      } else {
        store.setIn("pmwarn", key, n);
        const msg = store.getIn("pmmsg", sessionId, "Hi! The owner doesn't accept messages from unknown numbers until approved. Please wait for a reply.");
        await sock.sendMessage(jid, { text: `${msg}\n\n⚠️ Warning ${n}/${max}` }).catch(() => {});
      }
      return true;
    }
  }

  // Remember messages so they can be shown if deleted
  if (store.getIn("antidelete", sessionId, false) && !m.key.fromMe) {
    remember(`${sessionId}|${jid}|${m.key.id}`, m);
  }

  // Away auto-reply (private chats only, once per sender every 6 hours)
  const away = store.getIn("away", sessionId, null);
  if (away && isDm(jid) && !m.key.fromMe && !msg.reactionMessage) {
    const k = `${sessionId}|${jid}`;
    if (Date.now() - (awayReplied.get(k) || 0) > 6 * 3600e3) {
      awayReplied.set(k, Date.now());
      await sock.sendMessage(jid, { text: away }, { quoted: m }).catch(() => {});
    }
  }
  return false;
}

async function notifyOrder(sock, m, order, sessionId) {
  const ownerJid = `${sessionId}@s.whatsapp.net`;
  const who = m.key.participant || m.key.remoteJid;
  let lines = `${order.itemCount || "?"} item(s)`;
  let total = order.totalAmount1000 ? `${order.totalAmount1000 / 1000} ${order.totalCurrencyCode || ""}` : "";
  try {
    if (order.orderId && order.token) {
      const d = await sock.getOrderDetails(order.orderId, order.token);
      if (d?.products?.length) {
        lines = d.products.map((p) => `• ${p.name} x${p.quantity}`).join("\n");
      }
      if (d?.price?.total) total = `${d.price.total / 1000} ${d.price.currency || ""}`;
    }
  } catch {}
  await sock
    .sendMessage(ownerJid, {
      text: `🛍️ New order from @${digits(who)}\n${lines}\nTotal: ${total || "unknown"}${order.message ? `\nNote: ${order.message}` : ""}\n\nCharge them with .pay ${digits(who)} <amount>`,
      mentions: [who],
    })
    .catch(() => {});
}

const calledRecently = new Map();

// Reject calls and tell the caller to text instead
async function onCall(sock, calls, { sessionId }) {
  const message = store.getIn("anticall", sessionId, null);
  if (!message) return;
  for (const c of calls) {
    if (c.status !== "offer" || digits(c.from) === sessionId) continue;
    await sock.rejectCall(c.id, c.from).catch(() => {});
    const k = `${sessionId}|${c.from}`;
    if (Date.now() - (calledRecently.get(k) || 0) > 3600e3) {
      calledRecently.set(k, Date.now());
      await sock.sendMessage(c.from, { text: message }).catch(() => {});
    }
  }
}

// Welcome and goodbye messages
async function onParticipants(sock, ev) {
  invalidateMeta(ev.id);
  const section = ev.action === "add" ? "welcome" : ev.action === "remove" ? "goodbye" : null;
  if (!section || !store.has(section, ev.id)) return;

  const meta = await getMeta(sock, ev.id).catch(() => null);
  const jids = ev.participants.map((p) => (typeof p === "string" ? p : p.id || p.phoneNumber)).filter(Boolean);
  const template = store.getIn(`${section}Msg`, ev.id, greeting.DEFAULTS[section]);

  for (const j of jids) {
    const text = template
      .replace(/\{user\}/g, `@${digits(j)}`)
      .replace(/\{group\}/g, meta?.subject || "the group")
      .replace(/\{count\}/g, String(meta?.participants?.length ?? ""));
    const rules = section === "welcome" ? store.getIn("rules", ev.id, "") : "";
    await sock
      .sendMessage(ev.id, { text: rules ? `${text}\n\n📜 *Group rules*\n${rules}` : text, mentions: [j] })
      .catch(() => {});
  }
}

module.exports = { handle, onParticipants, onCall };
