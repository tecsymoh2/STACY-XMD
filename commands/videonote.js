const { getTarget, mediaType, downloadMedia } = require("../lib/utils");

module.exports = {
  name: "videonote",
  aliases: ["ptv"],
  category: "media",
  desc: "Send a video as a round video message (reply to a video)",
  async run({ sock, m, jid, reply }) {
    const target = getTarget(m);
    if (mediaType(target) !== "video") return reply("Reply to a short video with videonote.");
    await sock.sendMessage(jid, { video: await downloadMedia(sock, target), ptv: true }, { quoted: m });
  },
};
