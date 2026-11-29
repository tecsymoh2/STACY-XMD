module.exports = {
  name: "age",
  category: "tools",
  desc: "Work out an age: age 2001-05-10",
  async run({ args, reply, config }) {
    const m = (args[0] || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const birth = m && new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    if (!birth || birth > new Date() || +m[1] < 1900) return reply(`Usage: ${config.prefix}age YYYY-MM-DD`);
    const now = new Date();
    let years = now.getUTCFullYear() - birth.getUTCFullYear();
    let months = now.getUTCMonth() - birth.getUTCMonth();
    let days = now.getUTCDate() - birth.getUTCDate();
    if (days < 0) { months--; days += new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0)).getUTCDate(); }
    if (months < 0) { years--; months += 12; }
    const next = new Date(Date.UTC(now.getUTCFullYear(), birth.getUTCMonth(), birth.getUTCDate()));
    if (next <= now) next.setUTCFullYear(now.getUTCFullYear() + 1);
    reply(`🎂 ${years} years, ${months} months, ${days} days\nNext birthday in ${Math.ceil((next - now) / 864e5)} days.`);
  },
};
