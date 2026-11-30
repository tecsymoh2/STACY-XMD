const { getGroupContext } = require("../lib/utils");

const OPTS = { off: 0, "24h": 86400, "7d": 604800, "90d": 7776000 };

module.exports = {
  name: "ephemeral",
  aliases: ["disappear"],
  category: "group",
  desc: "Disappearing messages in this chat: ephemeral off|24h|7d|90d",
  async run({ sock, jid, args, senderJid, isGroup, isOwner, reply, config }) {
    const secs = OPTS[(args[0] || "").toLowerCase()];
    if (secs === undefined) return reply(`Use: ${config.prefix}ephemeral off|24h|7d|90d`);

    if (isGroup) {
      const g = await getGroupContext(sock, jid, senderJid);
      if (!g.isAdmin && !isOwner) return reply("Only group admins can use this.");
      if (!g.isBotAdmin) return reply("Make me a group admin first.");
      await sock.groupToggleEphemeral(jid, secs);
    } else {
      await sock.sendMessage(jid, { disappearingMessagesInChat: secs === 0 ? false : secs });
    }
    reply(secs === 0 ? "Disappearing messages off." : `Messages now disappear after ${args[0]}.`);
  },
};
