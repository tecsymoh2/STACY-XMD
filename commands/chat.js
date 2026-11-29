const { getContext, digits } = require("../lib/utils");

const DUR = { "8h": 8 * 3600e3, "1w": 7 * 864e5, always: 365 * 864e5 };

module.exports = {
  name: "chat",
  category: "tools",
  desc: "Chat actions: chat pin|unpin|archive|unarchive|mute 8h|1w|always|unmute|star|unstar|read",
  ownerOnly: true,
  async run({ sock, m, jid, args, sessionId, reply, config }) {
    const sub = (args[0] || "").toLowerCase();
    const last = [{ key: m.key, messageTimestamp: m.messageTimestamp }];
    const ctx = getContext(m);

    switch (sub) {
      case "pin": case "unpin":
        await sock.chatModify({ pin: sub === "pin" }, jid);
        break;
      case "archive": case "unarchive":
        await sock.chatModify({ archive: sub === "archive", lastMessages: last }, jid);
        break;
      case "mute": {
        const ms = DUR[(args[1] || "8h").toLowerCase()];
        if (!ms) return reply("Duration: 8h, 1w or always");
        await sock.chatModify({ mute: ms }, jid);
        break;
      }
      case "unmute":
        await sock.chatModify({ mute: null }, jid);
        break;
      case "read":
        await sock.chatModify({ markRead: true, lastMessages: last }, jid);
        break;
      case "star": case "unstar": {
        if (!ctx?.stanzaId) return reply("Reply to the message you want to star.");
        const fromMe = digits(ctx.participant || "") === sessionId;
        await sock.chatModify({ star: { messages: [{ id: ctx.stanzaId, fromMe }], star: sub === "star" } }, jid);
        break;
      }
      default:
        return reply(`Use: ${config.prefix}chat pin|unpin|archive|unarchive|mute <8h|1w|always>|unmute|star|unstar|read`);
    }
    reply("Done.");
  },
};
