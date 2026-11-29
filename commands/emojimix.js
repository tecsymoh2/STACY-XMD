const { UserError } = require("../lib/errors");

module.exports = {
  name: "emojimix",
  aliases: ["mix"],
  category: "media",
  cooldown: 5,
  desc: "Combine two emojis into a sticker: emojimix 😎+🔥",
  async run({ sock, m, jid, text, reply, config }) {
    const key = process.env.TENOR_API_KEY;
    if (!key) throw new UserError("Emoji mix isn't set up. The admin must set TENOR_API_KEY.");
    const parts = [...text.replace(/\s+/g, "")].filter((c) => /\p{Extended_Pictographic}/u.test(c));
    if (parts.length < 2) return reply(`Usage: ${config.prefix}emojimix 😎+🔥`);
    const q = encodeURIComponent(`${parts[0]}_${parts[1]}`);
    const res = await fetch(
      `https://tenor.googleapis.com/v2/featured?key=${key}&contentfilter=high&media_filter=png_transparent&component=proactive&collection=emoji_kitchen_v5&q=${q}`
    );
    const data = await res.json().catch(() => null);
    const url = data?.results?.[0]?.media_formats?.png_transparent?.url;
    if (!url) throw new UserError("Those two emojis can't be mixed.");
    const { Sticker, StickerTypes } = require("wa-sticker-formatter");
    const img = Buffer.from(await (await fetch(url)).arrayBuffer());
    const sticker = new Sticker(img, { pack: config.botName, author: "Emoji mix", type: StickerTypes.FULL, quality: 70 });
    await sock.sendMessage(jid, { sticker: await sticker.toBuffer() }, { quoted: m });
  },
};
