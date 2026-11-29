const { UserError } = require("../lib/errors");

module.exports = {
  name: "location",
  aliases: ["loc"],
  category: "tools",
  desc: "Send a map pin for a place: location Nairobi CBD",
  async run({ sock, m, jid, text, reply, config }) {
    if (!text) return reply(`Usage: ${config.prefix}location <place>`);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(text)}`,
      { headers: { "User-Agent": "STACY-XMD-bot/1.0" } }
    );
    const hit = (await res.json().catch(() => []))[0];
    if (!hit) throw new UserError("I couldn't find that place.");
    await sock.sendMessage(
      jid,
      {
        location: {
          degreesLatitude: parseFloat(hit.lat),
          degreesLongitude: parseFloat(hit.lon),
          name: text,
          address: hit.display_name,
        },
      },
      { quoted: m }
    );
  },
};
