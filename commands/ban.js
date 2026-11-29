const store = require("../lib/store");
const { getTargets, digits } = require("../lib/utils");

module.exports = {
  name: "ban",
  category: "owner",
  desc: "Stop someone using your bot (mention, reply, or number)",
  ownerOnly: true,
  async run({ m, args, sessionId, sender, reply }) {
    const targets = getTargets(m, args).map(digits).filter((n) => n && n !== sessionId);
    if (!targets.length) return reply("Mention or reply to the person, or give a number.");
    const list = new Set(store.getIn("banned", sessionId, []));
    targets.forEach((t) => list.add(t));
    store.setIn("banned", sessionId, [...list]);
    reply(`Banned ${targets.length} user(s) from using this bot.`);
  },
};
