const scheduler = require("../lib/scheduler");
const { digits } = require("../lib/utils");

module.exports = {
  name: "unremind",
  aliases: ["unschedule"],
  category: "tools",
  desc: "Delete a reminder or scheduled message by number",
  async run({ jid, args, sessionId, sender, isOwner, reply, config }) {
    const id = parseInt(args[0], 10);
    if (!id) return reply(`Usage: ${config.prefix}unremind <number>  (see ${config.prefix}reminders)`);
    const item = scheduler.forChat(sessionId, jid).find((r) => r.id === id);
    if (!item) return reply("No such item in this chat.");
    if (!isOwner && digits(item.by) !== sender) return reply("You can only remove your own items.");
    scheduler.remove(id);
    reply(`Removed #${id}.`);
  },
};
