const { invalidateMeta } = require("../lib/utils");

module.exports = {
  name: "setdesc",
  category: "group",
  desc: "Change the group description",
  groupOnly: true, adminOnly: true, botAdmin: true,
  async run({ sock, jid, text, reply, config }) {
    if (!text) return reply(`Usage: ${config.prefix}setdesc <text>`);
    await sock.groupUpdateDescription(jid, text);
    invalidateMeta(jid);
    reply("Description updated.");
  },
};
