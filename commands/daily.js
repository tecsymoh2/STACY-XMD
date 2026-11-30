const store = require("../lib/store");
const coins = require("../lib/coins");

module.exports = {
  name: "daily",
  aliases: ["claim"],
  category: "community",
  desc: "Claim your daily coins (streak bonus)",
  async run({ sessionId, sender, reply }) {
    const key = `${sessionId}|${sender}`;
    const rec = store.getIn("daily", key, { last: 0, streak: 0 });
    const since = Date.now() - rec.last;
    if (since < 24 * 3600e3) {
      const left = 24 * 3600e3 - since;
      return reply(`⏳ Come back in ${Math.floor(left / 3600e3)}h ${Math.floor((left % 3600e3) / 60e3)}m.`);
    }
    const streak = since < 48 * 3600e3 ? rec.streak + 1 : 1;
    const reward = 100 + Math.min(streak - 1, 6) * 20;
    store.setIn("daily", key, { last: Date.now(), streak });
    const total = coins.add(sessionId, sender, reward);
    reply(`🪙 +${reward} coins! Streak: ${streak} day(s).\nBalance: ${total}`);
  },
};
