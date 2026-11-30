const coins = require("../lib/coins");
const { getTargets, digits } = require("../lib/utils");

module.exports = {
  name: "balance",
  aliases: ["coins", "wallet"],
  category: "community",
  desc: "Show coins (yours, or balance @user)",
  async run({ m, args, sessionId, sender, reply }) {
    const who = getTargets(m, args)[0] ? digits(getTargets(m, args)[0]) : sender;
    const rank = coins.top(sessionId, 1000).findIndex(([u]) => u === who) + 1;
    reply(`🪙 ${who === sender ? "You have" : `${who} has`} *${coins.get(sessionId, who)}* coins${rank ? ` (rank #${rank})` : ""}.`);
  },
};
