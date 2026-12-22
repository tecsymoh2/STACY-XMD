require("./lib/logbuf"); // keep recent logs for the admin page
const config = require("./config");
const store = require("./lib/store");
const sessions = require("./lib/sessions");
const scheduler = require("./lib/scheduler");
const web = require("./lib/web");
const alerts = require("./lib/alerts");
const jobs = require("./lib/jobs");
const mpesa = require("./lib/mpesa");
const access = require("./lib/access");
const shop = require("./lib/shop");
const vault = require("./lib/crypto");
const boot = require("./lib/boot");
const { loadCommands } = require("./lib/handler");

loadCommands();
web.start(process.env.PORT || 3000);

async function main() {
  let pool = null;
  if (config.databaseUrl) {
    const neon = require("./lib/neonAuth");
    pool = neon.createPool(config.databaseUrl);
    await neon.initTable(pool);
    await store.init(neon.createBackend(pool, config.authPrefix).settings);
    console.log("[STACY XMD] Storage: Neon Postgres");
    if (vault.enabled()) {
      const n = await neon.encryptExisting(pool);
      console.log(`[STACY XMD] Encryption: ON${n ? ` (encrypted ${n} older record(s))` : ""}`);
    } else {
      console.log("[STACY XMD] Encryption: OFF (set ENCRYPTION_KEY to encrypt saved logins)");
    }
  } else {
    console.log("[STACY XMD] Storage: local files");
  }
  boot.init();
  sessions.configure(pool);
  scheduler.start(sessions.sock);
  alerts.init(sessions.sock);
  mpesa.onResult("access", access.onPayment);
  mpesa.onResult("order", shop.onPayment);
  jobs.start({ getSock: sessions.sock, listLinked: sessions.listLinked, unlink: sessions.unlink, pool });

  // Bring back every number that was linked before
  const linked = await sessions.listLinked();
  for (const id of linked) {
    console.log(`[STACY XMD] Starting session ${id}`);
    sessions.startSession(id);
  }

  // Optional: pair one number from the logs (the pairing website is easier)
  if (config.pairingNumber && config.pairingNumber.length < 8) {
    console.error(
      `[STACY XMD] PAIRING_NUMBER "${config.pairingNumber}" is not a full phone number. Use the country code plus the number, digits only (for example 254712345678), or leave it empty and use the pairing page. Ignoring it.`
    );
  } else if (config.pairingNumber && !linked.includes(config.pairingNumber)) {
    const entry = sessions.startSession(config.pairingNumber, { pairing: true, timeout: false });
    entry.codePromise
      .then((code) => {
        console.log(`\n[STACY XMD] Pairing code: ${code}`);
        console.log("WhatsApp > Linked Devices > Link with phone number\n");
      })
      .catch((e) => console.error("Could not get pairing code:", e.message));
  }

  if (!linked.length && !config.pairingNumber) {
    console.log("[STACY XMD] No linked numbers yet. Open the web page and pair one.");
  }
  console.log(
    config.pairOpen
      ? "[STACY XMD] Pairing page: OPEN (no password). Anyone with the link can start pairing; limits are on."
      : config.pairPassword
        ? "[STACY XMD] Pairing page: password required."
        : "[STACY XMD] Pairing page: only paid or granted numbers can pair."
  );
  if (!config.adminPassword) console.log("[STACY XMD] ADMIN_PASSWORD not set: /admin disabled.");
}

// A stray async error (for example a database hiccup) should be logged, not kill the bot
process.on("unhandledRejection", (e) => {
  console.error("[unhandledRejection]", e?.message || e);
  alerts.alert("crash", `Unexpected error: ${String(e?.message || e).slice(0, 150)}`);
});
process.on("uncaughtException", (e) => {
  console.error("[uncaughtException]", e?.message || e);
  alerts.alert("crash", `Unexpected error: ${String(e?.message || e).slice(0, 150)}`);
});

// Save pending settings before the host stops the container
process.on("SIGTERM", () => {
  store.set("heartbeat", Date.now());
  // hand the numbers over quickly to the next copy of the bot (deploys run two copies for a moment)
  Promise.race([sessions.releaseLocks().catch(() => {}), new Promise((r) => setTimeout(r, 3000))])
    .then(() => store.flush())
    .finally(() => process.exit(0));
});

main().catch((e) => {
  console.error("Startup failed:", e);
  process.exit(1);
});
