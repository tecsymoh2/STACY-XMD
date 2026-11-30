const { getContext } = require("../lib/utils");
const { UserError } = require("../lib/errors");

const TIMES = { "24h": 86400, "7d": 604800, "30d": 2592000 };

module.exports = {
  name: "pinmsg",
  aliases: ["pinmessage"],
  category: "tools",
  desc: "Pin a message in the chat (reply to it): pinmsg 24h|7d|30d|off",
  ownerOnly: true,
  async run({ sock, m, jid, args, sessionId, reply, config }) {
    const ctx = getContext(m);
    const v = (args[0] || "").toLowerCase();
    if (!ctx?.stanzaId || (v !== "off" && !TIMES[v])) return reply(`Reply to a message with: ${config.prefix}pinmsg 24h|7d|30d|off`);
    const key = {
      remoteJid: jid, id: ctx.stanzaId, participant: ctx.participant,
      fromMe: (ctx.participant || "").split("@")[0].split(":")[0] === sessionId,
    };
    try {
      await sock.sendMessage(jid, { pin: key, type: v === "off" ? 0 : 1, time: TIMES[v] });
    } catch (e) {
      console.error("[pinmsg]", e.message);
      throw new UserError("I couldn't pin that. In groups the bot may need to be an admin, and this needs a recent Baileys version.");
    }
  },
};
