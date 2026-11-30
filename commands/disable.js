const store = require("../lib/store");

module.exports = {
  name: "disable",
  category: "group",
  desc: "Turn a command off in this group: disable <command>",
  groupOnly: true,
  adminOnly: true,
  async run({ jid, args, commands, reply, config }) {
    const name = (args[0] || "").toLowerCase().replace(config.prefix, "");
    const cmd = commands.get(name);
    if (!cmd) return reply(`Usage: ${config.prefix}disable <command>  (e.g. ${config.prefix}disable ai)`);
    if (["disable", "enable", "disabled", "menu"].includes(cmd.name)) return reply("That command can't be turned off.");
    const list = new Set(store.getIn("groupdisabled", jid, []));
    list.add(cmd.name);
    store.setIn("groupdisabled", jid, [...list]);
    reply(`${config.prefix}${cmd.name} is now off for members of this group. Admins can still use it.`);
  },
};
