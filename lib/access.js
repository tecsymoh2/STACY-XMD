const store = require("./store");
const config = require("../config");
const audit = require("./audit");

const DAY = 864e5;

function grant(number, days, { receipt = "", source = "mpesa" } = {}) {
  const cur = store.getIn("access", number, null);
  const base = Math.max(Date.now(), cur?.until || 0);
  const until = base + days * DAY;
  store.setIn("access", number, { until, receipt: receipt || cur?.receipt || "", source, warned: false, expired: false });
  audit.record(source, "access granted", `${number} until ${new Date(until).toISOString().slice(0, 10)}`);
  return until;
}

const has = (number) => {
  const g = store.getIn("access", number, null);
  return !!g && g.until > Date.now();
};
const info = (number) => store.getIn("access", number, null);
const list = () => Object.entries(store.section("access")).map(([number, g]) => ({ number, ...g }));

function revoke(number) {
  store.setIn("access", number, undefined);
  audit.record("admin", "access revoked", number);
}

// Called by M-Pesa when a payment for access finishes
async function onPayment(rec, outcome, getSock) {
  if (!outcome.paid) return;
  const number = rec.meta?.waNumber;
  if (!number) return;
  const until = grant(number, rec.meta.days || config.planDays, { receipt: outcome.receipt || "", source: "mpesa" });
  const sock = getSock(number);
  if (sock) {
    await sock
      .sendMessage(`${number}@s.whatsapp.net`, { text: `✅ Payment received. Your access is active until ${new Date(until).toDateString()}.` })
      .catch(() => {});
  }
}

// Warn 3 days before expiry, unlink on expiry. The main owner never expires.
async function tick(getSock, unlink) {
  const now = Date.now();
  for (const g of list()) {
    if (g.number === config.ownerNumber || g.expired) continue;
    const sock = getSock(g.number);
    if (g.until <= now) {
      g.expired = true;
      store.setIn("access", g.number, { ...g, number: undefined });
      if (sock) {
        await sock.sendMessage(`${g.number}@s.whatsapp.net`, { text: `⌛ Your ${config.botName} access has ended and the bot is being unlinked.${config.publicUrl ? ` Renew at ${config.publicUrl}` : ""}` }).catch(() => {});
      }
      await unlink(g.number).catch((e) => console.error("[access] unlink failed:", e.message));
      audit.record("system", "access expired", g.number);
    } else if (!g.warned && g.until - now <= 3 * DAY && sock) {
      store.setIn("access", g.number, { ...g, number: undefined, warned: true });
      await sock.sendMessage(`${g.number}@s.whatsapp.net`, { text: `⏳ Your ${config.botName} access ends on ${new Date(g.until).toDateString()}.${config.publicUrl ? ` Renew at ${config.publicUrl}` : ""}` }).catch(() => {});
    }
  }
}

module.exports = { grant, has, info, list, revoke, onPayment, tick };
