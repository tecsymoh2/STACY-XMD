const { UserError } = require("../lib/errors");

module.exports = {
  name: "join",
  category: "group",
  desc: "Join a group from an invite link",
  ownerOnly: true,
  async run({ sock, text, reply, config }) {
    const code = (text.match(/chat\.whatsapp\.com\/([A-Za-z0-9]+)/) || [])[1];
    if (!code) return reply(`Usage: ${config.prefix}join https://chat.whatsapp.com/XXXX`);
    try {
      await sock.groupAcceptInvite(code);
    } catch {
      throw new UserError("Could not join. The link may be expired, or the group needs admin approval.");
    }
    reply("Joined (or requested to join).");
  },
};
