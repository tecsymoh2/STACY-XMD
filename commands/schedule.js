const scheduler = require("../lib/scheduler");
const { getGroupContext } = require("../lib/utils");

module.exports = {
  name: "schedule",
  category: "tools",
  desc: "Send a message later: schedule 18:30 text | schedule daily 08:00 text",
  async run({ sock, m, jid, args, sessionId, senderJid, isGroup, isOwner, reply, config }) {
    if (isGroup && !isOwner) {
      const g = await getGroupContext(sock, jid, senderJid);
      if (!g.isAdmin) return reply("Only group admins can schedule messages here.");
    }
    const when = scheduler.parseWhen(args);
    if (!when || !when.rest) {
      return reply(
        `Usage:\n${config.prefix}schedule 2h Meeting starts\n${config.prefix}schedule at 18:30 Dinner time\n${config.prefix}schedule daily 08:00 Good morning!\n(${config.timezone} time)`
      );
    }
    if (scheduler.countFor(sessionId) >= 50) return reply("Too many scheduled items. Remove some first.");
    const by = m.key.participant || (m.key.fromMe ? `${sessionId}@s.whatsapp.net` : jid);
    const id = scheduler.add({
      kind: "schedule", session: sessionId, jid, by,
      at: when.at, repeat: when.repeat, hh: when.hh, mm: when.mm, text: when.rest,
    });
    reply(`✅ Scheduled #${id}: ${when.repeat ? `every day at ${when.hh}:${String(when.mm).padStart(2, "0")}, next ` : ""}${scheduler.fmt(when.at)}`);
  },
};
