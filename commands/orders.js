const store = require("../lib/store");

module.exports = {
  name: "orders",
  category: "business",
  desc: "Show your latest shop orders",
  ownerOnly: true,
  async run({ sock, jid, m, sessionId, reply }) {
    const rows = Object.values(store.section("orders"))
      .filter((o) => o.session === sessionId)
      .sort((a, b) => b.id - a.id)
      .slice(0, 10);
    if (!rows.length) return reply("No orders yet.");
    const icon = { paid: "💰", placed: "📝", awaiting_payment: "⏳", failed: "❌", done: "✅" };
    await sock.sendMessage(jid, {
      text: `🛍️ *Latest orders*\n\n${rows.map((o) => `${icon[o.status] || "•"} #${o.id} @${o.customer} - KES ${o.total} (${o.status})\n   ${o.items.map((l) => `${l.name} x${l.qty}`).join(", ")}`).join("\n")}\n\nFinish one with .orderdone <id>`,
      mentions: rows.map((o) => o.jid),
    }, { quoted: m });
  },
};
