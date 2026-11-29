const QRCode = require("qrcode");

module.exports = {
  name: "qr",
  aliases: ["qrcode"],
  category: "tools",
  desc: "Make a QR code from text or a link: qr https://example.com",
  async run({ sock, m, jid, text, reply, config }) {
    if (!text) return reply(`Usage: ${config.prefix}qr <text or link>`);
    if (text.length > 800) return reply("That's too long for a QR code. Keep it under 800 characters.");
    const img = await QRCode.toBuffer(text, { width: 512, margin: 2 });
    await sock.sendMessage(jid, { image: img, caption: "Scan me" }, { quoted: m });
  },
};
