const { getContext } = require("../lib/utils");
const { UserError } = require("../lib/errors");

module.exports = {
  name: "edit",
  category: "tools",
  desc: "Edit a message you sent (reply to it): edit <new text>",
  ownerOnly: true,
  async run({ sock, m, jid, text, reply, config }) {
    const ctx = getContext(m);
    if (!ctx?.stanzaId || !text) return reply(`Reply to one of your own messages with: ${config.prefix}edit <new text>`);
    try {
      await sock.sendMessage(jid, { text, edit: { remoteJid: jid, id: ctx.stanzaId, fromMe: true } });
    } catch {
      throw new UserError("I couldn't edit that. WhatsApp only lets you edit your own text messages within 15 minutes.");
    }
  },
};
