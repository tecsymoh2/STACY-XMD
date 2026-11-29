const coins = require("../lib/coins");
const { getTargets, digits } = require("../lib/utils");

module.exports = {
  name: "give",
  aliases: ["pay2"],
  category: "community",
  desc: "Send coins to someone: give @user 50",
  async run({ m, args, sessionId, sender, reply, config }) {
    const target = getTargets(m, args)[0];
    const n = parseInt(args.find((a) => /^\d{1,7}$/.test(a)) || "", 10);
    if (!target || !(n >= 1)) return reply(`Usage: ${config.prefix}give @user <amount>`);
    const to = digits(target);
    if (to === sender) return reply("You can't give coins to yourself.");
    if (coins.get(sessionId, sender) < n) return reply("You don't have that many coins.");
    coins.add(sessionId, sender, -n);
    coins.add(sessionId, to, n);
    reply(`✅ Sent ${n} coins to ${to}. Your balance: ${coins.get(sessionId, sender)}`);
  },
};
