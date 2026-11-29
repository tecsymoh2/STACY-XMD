const store = require("../lib/store");
const { getGroupContext } = require("../lib/utils");

module.exports = {
  name: "rules",
  category: "group",
  desc: "Group rules: rules | rules set <text> | rules clear (new members get them)",
  groupOnly: true,
  async run({ sock, jid, args, text, senderJid, isOwner, reply, config }) {
    const sub = (args[0] || "").toLowerCase();
    if (sub === "set" || sub === "clear") {
      const g = await getGroupContext(sock, jid, senderJid);
      if (!g.isAdmin && !isOwner) return reply("Only group admins can change the rules.");
      if (sub === "clear") {
        store.setIn("rules", jid, undefined);
        return reply("Rules cleared.");
      }
      const body = text.replace(/^set\s*/i, "").trim();
      if (!body) return reply(`Usage: ${config.prefix}rules set <text>`);
      store.setIn("rules", jid, body);
      return reply("Rules saved. New members will see them with the welcome message (if welcome is on).");
    }
    const rules = store.getIn("rules", jid, "");
    reply(rules ? `📜 *Group rules*\n\n${rules}` : "No rules set yet. Admins can use: rules set <text>");
  },
};
