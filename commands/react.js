const { getContext, digits } = require("../lib/utils");

module.exports = {
  name: "react",
  category: "tools",
  desc: "React to a message with an emoji (reply to it): react 🔥",
  ownerOnly: true,
  async run({ sock, m, jid, args, sessionId, reply }) {
    const ctx = getContext(m);
    if (!ctx?.stanzaId || !args[0]) return reply("Reply to a message with: react <emoji>");
    await sock.sendMessage(jid, {
      react: {
        text: args[0],
        key: {
          remoteJid: jid,
          id: ctx.stanzaId,
          fromMe: digits(ctx.participant || "") === sessionId,
          participant: ctx.participant,
        },
      },
    });
  },
};
