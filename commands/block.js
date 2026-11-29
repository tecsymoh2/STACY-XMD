const { getTargets, digits } = require("../lib/utils");

module.exports = {
  name: "block",
  category: "profile",
  desc: "Block people: block @user | block remove @user | block list",
  ownerOnly: true,
  async run({ sock, m, args, reply, config }) {
    const sub = (args[0] || "").toLowerCase();
    if (sub === "list") {
      const list = (await sock.fetchBlocklist()) || [];
      return reply(list.length ? `Blocked (${list.length}):\n${list.map((j) => digits(j)).join("\n")}` : "Nobody is blocked.");
    }
    const remove = sub === "remove" || sub === "off";
    const targets = getTargets(m, remove ? args.slice(1) : args);
    if (!targets.length) return reply(`Use: ${config.prefix}block @user | block remove @user | block list`);
    for (const t of targets) await sock.updateBlockStatus(t, remove ? "unblock" : "block");
    reply(remove ? "Unblocked." : "Blocked.");
  },
};
