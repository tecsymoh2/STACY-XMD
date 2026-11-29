module.exports = {
  name: "countdown",
  aliases: ["daysuntil"],
  category: "tools",
  desc: "Days until a date: countdown 2026-12-25",
  async run({ args, reply, config }) {
    const m = (args[0] || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return reply(`Usage: ${config.prefix}countdown YYYY-MM-DD`);
    const target = Date.UTC(+m[1], +m[2] - 1, +m[3]);
    const today = new Date().toLocaleDateString("en-CA", { timeZone: config.timezone }).split("-").map(Number);
    const days = Math.round((target - Date.UTC(today[0], today[1] - 1, today[2])) / 864e5);
    reply(days > 0 ? `⏳ ${days} day(s) to go (${Math.floor(days / 7)} weeks, ${days % 7} days).` : days === 0 ? "🎉 That's today!" : `That date was ${-days} day(s) ago.`);
  },
};
