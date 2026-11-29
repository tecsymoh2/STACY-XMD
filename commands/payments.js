const store = require("../lib/store");

module.exports = {
  name: "payments",
  category: "finance",
  desc: "Show your last 5 M-Pesa requests",
  ownerOnly: true,
  async run({ sessionId, reply }) {
    const rows = Object.values(store.section("payments"))
      .filter((p) => p.session === sessionId)
      .sort((a, b) => b.at - a.at)
      .slice(0, 5);
    if (!rows.length) return reply("No payment requests yet.");
    const icon = { paid: "✅", failed: "❌", pending: "⏳" };
    reply(
      rows
        .map((p) => `${icon[p.status] || "•"} KES ${p.amount} · ${p.phone}${p.receipt ? " · " + p.receipt : ""}`)
        .join("\n")
    );
  },
};
