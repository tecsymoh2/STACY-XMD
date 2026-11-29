const contacts = require("../lib/contacts");
const { getTarget, mediaType, downloadMedia } = require("../lib/utils");

module.exports = {
  name: "status",
  aliases: ["poststatus"],
  category: "tools",
  desc: "Post a status: status <text> | reply to an image/video: status <caption>",
  ownerOnly: true,
  async run({ sock, m, text, sessionId, reply, config }) {
    const me = `${sessionId}@s.whatsapp.net`;
    const audience = [...new Set([me, ...contacts.list(sessionId)])];
    const target = getTarget(m);
    const type = mediaType(target);

    if (type === "image" || type === "video") {
      const buffer = await downloadMedia(sock, target);
      await sock.sendMessage(
        "status@broadcast",
        { [type]: buffer, caption: text || undefined },
        { statusJidList: audience }
      );
    } else if (text) {
      await sock.sendMessage(
        "status@broadcast",
        { text, backgroundColor: "#128C7E", font: 2 },
        { statusJidList: audience }
      );
    } else {
      return reply(`Use: ${config.prefix}status <text>, or reply to an image/video with ${config.prefix}status <caption>`);
    }
    reply(`Status posted for ${audience.length - 1} known contact(s). I only know people who messaged this number or were synced since the bot started.`);
  },
};
