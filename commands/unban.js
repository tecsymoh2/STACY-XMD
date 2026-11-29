const store = require("../lib/store");
const { getTargets, digits } = require("../lib/utils");

module.exports = {
  name: "unban",
  category: "owner",
  desc: "Let a banned person use your bot again",
  ownerOnly: true,
  async run({ m, args, sessionId, reply }) {
    const targets = getTargets(m, args).map(digits);
    if (!targets.length) return reply("Mention or reply to the person, or give a number.");
    store.setIn("banned", sessionId, store.getIn("banned", sessionId, []).filter((n) => !targets.includes(n)));
    reply("Unbanned.");
  },
};
