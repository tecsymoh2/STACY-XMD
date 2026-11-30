const { speak } = require("../lib/tts");

const LANGS = ["en", "sw", "fr", "es", "de", "pt", "it", "hi", "ar", "ja", "ko", "zh-CN"];

module.exports = {
  name: "tts",
  aliases: ["say", "speak"],
  category: "ai",
  cooldown: 5,
  desc: "Turn text into a voice note (tts sw Habari yako)",
  async run({ sock, m, jid, args, reply, config }) {
    let lang = "en";
    if (args.length > 1 && LANGS.includes(args[0])) lang = args.shift();
    const text = args.join(" ").trim();
    if (!text) return reply(`Usage: ${config.prefix}tts [lang] <text>  (langs: ${LANGS.join(", ")})`);
    if (text.length > 500) return reply("Keep it under 500 characters.");
    const audio = await speak(text, lang);
    await sock.sendMessage(jid, { audio, mimetype: "audio/ogg; codecs=opus", ptt: true }, { quoted: m });
  },
};
