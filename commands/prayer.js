const { UserError } = require("../lib/errors");

module.exports = {
  name: "prayer",
  aliases: ["salah"],
  category: "tools",
  desc: "Prayer times: prayer Nairobi, Kenya",
  async run({ text, reply, config }) {
    const [city, country] = (text || "").split(",").map((s) => s.trim());
    if (!city) return reply(`Usage: ${config.prefix}prayer Mombasa, Kenya`);
    const res = await fetch(
      `https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(city)}&country=${encodeURIComponent(country || "Kenya")}&method=2`
    );
    const t = (await res.json().catch(() => null))?.data?.timings;
    if (!t) throw new UserError("I couldn't find prayer times for that place.");
    reply(`🕌 *${city}${country ? ", " + country : ""}*\n\nFajr: ${t.Fajr}\nSunrise: ${t.Sunrise}\nDhuhr: ${t.Dhuhr}\nAsr: ${t.Asr}\nSunset/Maghrib: ${t.Maghrib}\nIsha: ${t.Isha}`);
  },
};
