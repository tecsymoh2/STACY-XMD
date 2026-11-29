const { invalidateMeta } = require("../lib/utils");

module.exports = {
  name: "setname",
  category: "group",
  desc: "Change the group name",
  groupOnly: true, adminOnly: true, botAdmin: true,
  async run({ sock, jid, text, reply, config }) {
    if (!text) return reply(`Usage: ${config.prefix}setname <new name>`);
    await sock.groupUpdateSubject(jid, text);
    invalidateMeta(jid);
    reply("Group name updated.");
  },
};
