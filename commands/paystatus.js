const store = require("../lib/store");
const mpesa = require("../lib/mpesa");
const sessions = require("../lib/sessions");
const { UserError } = require("../lib/errors");

module.exports = {
  name: "paystatus",
  aliases: ["checkpay"],
  category: "finance",
  desc: "Ask Safaricom about payments that never reported back",
  ownerOnly: true,
  async run({ sessionId, reply, config }) {
    if (!mpesa.enabled()) throw new UserError("M-Pesa is not configured on the server.");
    if (!config.ownerNumber || sessionId !== config.ownerNumber) {
      throw new UserError("Only the main owner account can use payments.");
    }
    const checked = await mpesa.reconcile(sessions.sock, { force: true });
    const rows = Object.values(store.section("payments")).sort((a, b) => b.at - a.at).slice(0, 5);
    const icon = { paid: "✅", failed: "❌", pending: "⏳" };
    reply(`Checked ${checked} pending payment(s).\n\n${rows.length ? rows.map((p) => `${icon[p.status] || "•"} KES ${p.amount} · ${p.phone} · ${p.purpose || "pay"}${p.receipt ? " · " + p.receipt : ""}`).join("\n") : "No payments yet."}`);
  },
};
