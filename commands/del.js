const { getContext, getGroupContext, digits } = require("../lib/utils");

module.exports = {
  name: "del",
  aliases: ["delete"],
  category: "tools",
  desc: "Delete a message for everyone (reply to it)",
  async run({ sock, m, jid, sessionId, senderJid, isGroup, isOwner, reply }) {
    const ctx = getContext(m);
    if (!ctx?.stanzaId) return reply("Reply to the message you want to delete.");
    const fromMe = digits(ctx.participant || (isGroup ? "" : jid)) === sessionId || (!isGroup && !ctx.participant && m.key.fromMe);
    if (!isOwner) {
      if (!isGroup) return reply("Only the owner can use this here.");
      const g = await getGroupContext(sock, jid, senderJid);
      if (!g.isAdmin) return reply("Only group admins can use this.");
      if (!fromMe && !g.isBotAdmin) return reply("Make me a group admin first.");
    }
    await sock.sendMessage(jid, {
      delete: { remoteJid: jid, id: ctx.stanzaId, fromMe, participant: ctx.participant },
    });
  },
};
