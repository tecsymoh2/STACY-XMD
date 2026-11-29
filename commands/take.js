const { Sticker, StickerTypes } = require("wa-sticker-formatter");
const { getTarget, mediaType, downloadMedia } = require("../lib/utils");

module.exports = {
  name: "take",
  aliases: ["steal"],
  category: "media",
  desc: "Rename a sticker's pack: reply to it with take Pack | Author",
  async run({ sock, m, jid, text, reply, config }) {
    const target = getTarget(m);
    if (mediaType(target) !== "sticker") return reply(`Reply to a sticker with: ${config.prefix}take Pack name | Author`);
    const [pack, author] = text.split("|").map((s) => s.trim());
    const buf = await downloadMedia(sock, target);
    const sticker = new Sticker(buf, {
      pack: pack || config.botName,
      author: author || "",
      type: StickerTypes.FULL,
      quality: 70,
    });
    await sock.sendMessage(jid, { sticker: await sticker.toBuffer() }, { quoted: m });
  },
};
