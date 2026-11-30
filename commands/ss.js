const { UserError } = require("../lib/errors");

module.exports = {
  name: "ss",
  aliases: ["screenshot"],
  category: "tools",
  cooldown: 5,
  desc: "Screenshot of a website: ss example.com",
  async run({ sock, m, jid, text, reply, config }) {
    if (!text) return reply(`Usage: ${config.prefix}ss example.com`);
    let url = text.trim();
    if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
    try {
      const u = new URL(url);
      if (!/\./.test(u.hostname)) throw new Error("bad host");
    } catch {
      throw new UserError("That doesn't look like a valid website address.");
    }
    // Uses the free thum.io screenshot service
    const shot = `https://image.thum.io/get/width/1200/crop/800/noanimate/${url}`;
    try {
      await sock.sendMessage(jid, { image: { url: shot }, caption: url }, { quoted: m });
    } catch {
      throw new UserError("Couldn't take that screenshot. The site may block it.");
    }
  },
};
