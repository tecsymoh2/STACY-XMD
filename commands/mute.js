const scheduler = require("../lib/scheduler");

module.exports = {
  name: "mute",
  aliases: ["close"],
  category: "group",
  desc: "Only admins can send messages: mute [30m|2h|1d]",
  groupOnly: true,
  adminOnly: true,
  botAdmin: true,
  async run({ sock, m, jid, args, sessionId, reply }) {
    await sock.groupSettingUpdate(jid, "announcement");
    const when = args[0] ? scheduler.parseWhen([args[0]]) : null;
    if (when && !when.repeat) {
      const by = m.key.participant || `${sessionId}@s.whatsapp.net`;
      scheduler.add({ kind: "unmute", session: sessionId, jid, by, at: when.at, text: "unmute" });
      return reply(`Group muted. It will reopen ${scheduler.fmt(when.at)}.`);
    }
    reply("Group muted. Only admins can chat.");
  },
};
