const store = require("../lib/store");
const { getGroupContext, digits } = require("../lib/utils");
const { parts } = require("../lib/jobs");

const norm = (s) => {
  const m = (s || "").match(/^(\d{1,2})[-/](\d{1,2})$/);
  if (!m) return null;
  const d = +m[1], mo = +m[2];
  return d >= 1 && d <= 31 && mo >= 1 && mo <= 12 ? `${String(d).padStart(2, "0")}-${String(mo).padStart(2, "0")}` : null;
};

module.exports = {
  name: "birthday",
  aliases: ["bday"],
  category: "community",
  desc: "Birthdays: birthday set 14-05 | remove | list | on|off (admins: auto wishes)",
  groupOnly: true,
  async run({ sock, jid, args, sender, senderJid, isOwner, sessionId, reply, config }) {
    const a = (args[0] || "list").toLowerCase();
    const all = { ...store.getIn("birthdays", jid, {}) };

    if (a === "set") {
      const d = norm(args[1]);
      if (!d) return reply(`Usage: ${config.prefix}birthday set DD-MM  (e.g. 14-05)`);
      all[sender] = d;
      store.setIn("birthdays", jid, all);
      return reply(`Saved your birthday: ${d.replace("-", "/")} 🎂`);
    }
    if (a === "remove") {
      delete all[sender];
      store.setIn("birthdays", jid, all);
      return reply("Removed your birthday.");
    }
    if (a === "on" || a === "off") {
      const g = await getGroupContext(sock, jid, senderJid);
      if (!g.isAdmin && !isOwner) return reply("Only group admins can switch this.");
      store.setIn("birthdayon", jid, a === "on" ? sessionId : undefined);
      return reply(a === "on" ? `Birthday wishes ON. I'll post at ${config.birthdayTime} on the day.` : "Birthday wishes OFF.");
    }

    const [y, mo, d] = parts().date.split("-").map(Number);
    const today = Date.UTC(y, mo - 1, d);
    const rows = Object.entries(all).map(([u, dm]) => {
      const [dd, mm] = dm.split("-").map(Number);
      let next = Date.UTC(y, mm - 1, dd);
      if (next < today) next = Date.UTC(y + 1, mm - 1, dd);
      return { u, dm, days: Math.round((next - today) / 864e5) };
    }).sort((x, y2) => x.days - y2.days).slice(0, 6);
    if (!rows.length) return reply(`No birthdays saved. Add yours: ${config.prefix}birthday set 14-05`);
    await sock.sendMessage(jid, {
      text: `🎂 *Upcoming birthdays*\n\n${rows.map((r) => `@${r.u} - ${r.dm.replace("-", "/")} ${r.days === 0 ? "(today! 🎉)" : `(in ${r.days}d)`}`).join("\n")}`,
      mentions: rows.map((r) => `${r.u}@s.whatsapp.net`),
    });
  },
};
