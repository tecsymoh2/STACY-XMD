const { getContext } = require("../lib/utils");
const { UserError } = require("../lib/errors");

module.exports = {
  name: "translate",
  aliases: ["tr"],
  category: "tools",
  cooldown: 5,
  desc: "Translate text: translate sw Good morning (or reply to a message)",
  async run({ m, args, reply, config }) {
    const lang = (args[0] || "").toLowerCase();
    if (!/^[a-z]{2,3}(-[a-z]{2})?$/i.test(lang)) {
      return reply(`Usage: ${config.prefix}translate <language code> <text>\nExample: ${config.prefix}translate sw Good morning\nOr reply to a message with: ${config.prefix}translate fr`);
    }
    let text = args.slice(1).join(" ");
    if (!text) {
      const q = getContext(m)?.quotedMessage;
      text = q?.conversation || q?.extendedTextMessage?.text || q?.imageMessage?.caption || "";
    }
    if (!text) return reply("Give me some text, or reply to a message.");
    text = text.slice(0, 1500);

    const res = await fetch(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(lang)}&dt=t&q=${encodeURIComponent(text)}`
    );
    const data = await res.json().catch(() => null);
    const out = data?.[0]?.map((x) => x[0]).join("");
    if (!out) throw new UserError("I couldn't translate that. Check the language code (en, sw, fr, es, ar, ...).");
    reply(`🌍 ${out}`);
  },
};
