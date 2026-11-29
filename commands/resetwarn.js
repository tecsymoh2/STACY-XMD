const store = require("../lib/store");
const { getTargets, digits } = require("../lib/utils");

module.exports = {
  name: "resetwarn",
  category: "group",
  desc: "Clear a member's warnings (mention or reply)",
  groupOnly: true,
  adminOnly: true,
  async run({ jid, m, args, reply }) {
    const t = getTargets(m, args)[0];
    if (!t) return reply("Mention or reply to the person.");
    store.setIn("warns", `${jid}|${digits(t)}`, undefined);
    reply("Warnings cleared.");
  },
};
