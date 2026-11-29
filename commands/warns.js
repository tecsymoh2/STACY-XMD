const store = require("../lib/store");
const { getTargets, digits } = require("../lib/utils");

module.exports = {
  name: "warns",
  category: "group",
  desc: "Show warnings (mention or reply, or your own)",
  groupOnly: true,
  async run({ jid, m, args, sender, reply }) {
    const t = getTargets(m, args)[0];
    const who = t ? digits(t) : sender;
    const n = store.getIn("warns", `${jid}|${who}`, 0);
    reply(`${who} has ${n}/${store.getIn("warnlimit", jid, 3)} warnings.`);
  },
};
