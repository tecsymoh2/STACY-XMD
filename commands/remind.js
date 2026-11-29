const scheduler = require("../lib/scheduler");

module.exports = {
  name: "remind",
  aliases: ["reminder"],
  category: "tools",
  desc: "Set a reminder: remind 10m call John | remind at 18:30 pay rent",
  async run({ m, jid, args, sessionId, senderJid, reply, config }) {
    const when = scheduler.parseWhen(args);
    if (!when || !when.rest) {
      return reply(
        `Usage:\n${config.prefix}remind 10m call John\n${config.prefix}remind 1h30m check oven\n${config.prefix}remind at 18:30 pay rent\n(${config.timezone} time)`
      );
    }
    if (when.repeat) return reply(`Repeating messages use ${config.prefix}schedule daily 08:00 <text>`);
    if (scheduler.countFor(sessionId) >= 50) return reply("Too many scheduled items. Remove some first.");
    const by = m.key.participant || (m.key.fromMe ? `${sessionId}@s.whatsapp.net` : jid);
    const id = scheduler.add({ kind: "remind", session: sessionId, jid, by, at: when.at, text: when.rest });
    reply(`✅ Reminder #${id} set for ${scheduler.fmt(when.at)}`);
  },
};
