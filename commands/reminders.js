const scheduler = require("../lib/scheduler");

module.exports = {
  name: "reminders",
  aliases: ["schedules", "tasks"],
  category: "tools",
  desc: "List reminders and scheduled messages in this chat",
  async run({ jid, sessionId, reply, config }) {
    const items = scheduler.forChat(sessionId, jid);
    if (!items.length) return reply("Nothing scheduled in this chat.");
    const lines = items.map(
      (r) =>
        `#${r.id} ${r.kind === "remind" ? "⏰" : "📅"} ${scheduler.fmt(r.at)}${r.repeat ? " (daily)" : ""}: ${r.text.slice(0, 60)}`
    );
    reply(`${lines.join("\n")}\n\nRemove with ${config.prefix}unremind <id>`);
  },
};
