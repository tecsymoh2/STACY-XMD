const store = require("../lib/store");

module.exports = {
  name: "enable",
  category: "group",
  desc: "Turn a command back on in this group: enable <command>",
  groupOnly: true,
  adminOnly: true,
  async run({ jid, args, commands, reply, config }) {
    const name = (args[0] || "").toLowerCase().replace(config.prefix, "");
    const cmd = commands.get(name);
    if (!cmd) return reply(`Usage: ${config.prefix}enable <command>`);
    const list = store.getIn("groupdisabled", jid, []).filter((c) => c !== cmd.name);
    store.setIn("groupdisabled", jid, list.length ? list : undefined);
    reply(`${config.prefix}${cmd.name} is back on.`);
  },
};
