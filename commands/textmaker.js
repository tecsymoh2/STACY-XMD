const textfx = require("../lib/textfx");
const { UserError } = require("../lib/errors");

module.exports = {
  name: "textmaker",
  aliases: ["logo", "fx"],
  category: "media",
  cooldown: 5,
  desc: "Stylish text image: textmaker neon STACY (styles: neon fire gold glitch matrix ice)",
  async run({ sock, m, jid, args, reply, config }) {
    const style = (args[0] || "").toLowerCase();
    const text = args.slice(1).join(" ").trim();
    if (!textfx.styles.includes(style) || !text) {
      return reply(`Usage: ${config.prefix}textmaker <style> <text>\nStyles: ${textfx.styles.join(", ")}`);
    }
    if (text.length > 24) return reply("Keep the text under 24 characters.");
    let img;
    try {
      img = await textfx.render(text, style);
    } catch (e) {
      console.error("[textmaker]", e.message);
      throw new UserError("I couldn't draw that text. Try simpler characters.");
    }
    await sock.sendMessage(jid, { image: img, caption: `${style}: ${text}` }, { quoted: m });
  },
};
