const store = require("../lib/store");
const { getTargets, digits } = require("../lib/utils");

module.exports = {
  name: "unsilence",
  category: "group",
  desc: "Let a silenced member talk again",
  groupOnly: true, adminOnly: true,
  async run({ jid, m, args, reply }) {
    const targets = getTargets(m, args);
    if (!targets.length) return reply("Mention or reply to the member.");
    for (const t of targets) store.setIn("silenced", `${jid}|${digits(t)}`, undefined);
    reply("Done. They can talk again.");
  },
};
