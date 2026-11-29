const { UserError } = require("../lib/errors");

const OPTS = { off: 0, "24h": 86400, "7d": 604800, "90d": 7776000 };

module.exports = {
  name: "defaultephemeral",
  aliases: ["defaultdisappear"],
  category: "profile",
  desc: "Default disappearing timer for new chats: defaultephemeral off|24h|7d|90d",
  ownerOnly: true,
  async run({ sock, args, reply, config }) {
    const secs = OPTS[(args[0] || "").toLowerCase()];
    if (secs === undefined) return reply(`Use: ${config.prefix}defaultephemeral off|24h|7d|90d`);
    try {
      await sock.updateDefaultDisappearingMode(secs);
    } catch {
      throw new UserError("That setting isn't available on this WhatsApp version.");
    }
    reply(secs === 0 ? "New chats won't disappear by default." : `New chats will have disappearing messages set to ${args[0]}.`);
  },
};
