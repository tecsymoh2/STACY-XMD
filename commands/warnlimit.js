const store = require("../lib/store");

module.exports = {
  name: "warnlimit",
  category: "group",
  desc: "Set how many warnings lead to a kick (default 3)",
  groupOnly: true,
  adminOnly: true,
  async run({ jid, args, reply, config }) {
    const n = parseInt(args[0], 10);
    if (!(n >= 1 && n <= 10)) {
      return reply(`Limit is ${store.getIn("warnlimit", jid, 3)}. Use: ${config.prefix}warnlimit 1-10`);
    }
    store.setIn("warnlimit", jid, n);
    reply(`Members are removed after ${n} warnings.`);
  },
};
