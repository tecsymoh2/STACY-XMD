const store = require("../lib/store");

module.exports = {
  name: "note",
  aliases: ["notes"],
  category: "tools",
  desc: "Personal notes: note add <text> | list | del <n> | clear",
  async run({ args, text, sessionId, sender, reply, config }) {
    const key = `${sessionId}|${sender}`;
    const list = store.getIn("notes", key, []);
    const a = (args[0] || "list").toLowerCase();

    if (a === "add") {
      const t = text.replace(/^add\s*/i, "").trim().slice(0, 300);
      if (!t) return reply(`Usage: ${config.prefix}note add <text>`);
      if (list.length >= 50) return reply("You have 50 notes already. Delete some first.");
      store.setIn("notes", key, [...list, t]);
      return reply(`Saved as note #${list.length + 1}.`);
    }
    if (a === "del") {
      const n = parseInt(args[1], 10);
      if (!(n >= 1 && n <= list.length)) return reply("Use: note del <number>");
      store.setIn("notes", key, list.filter((_, i) => i !== n - 1));
      return reply("Deleted.");
    }
    if (a === "clear") {
      store.setIn("notes", key, undefined);
      return reply("All your notes were deleted.");
    }
    reply(list.length ? `📒 *Your notes*\n\n${list.map((t, i) => `${i + 1}. ${t}`).join("\n")}` : `No notes yet. Add one: ${config.prefix}note add buy milk`);
  },
};
