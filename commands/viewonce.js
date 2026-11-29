const { getTarget, mediaType, downloadMedia } = require("../lib/utils");

module.exports = {
  name: "viewonce",
  aliases: ["vo"],
  category: "media",
  desc: "Send an image/video as view-once (reply to it)",
  async run({ sock, m, jid, text, reply }) {
    const target = getTarget(m);
    const type = mediaType(target);
    if (type !== "image" && type !== "video") return reply("Reply to an image or video.");
    const buffer = await downloadMedia(sock, target);
    await sock.sendMessage(jid, { [type]: buffer, viewOnce: true, caption: text || undefined }, { quoted: m });
  },
};
