const store = require("../lib/store");

module.exports = {
  name: "todo",
  aliases: ["todos"],
  category: "tools",
  desc: "Your to-do list: todo add <text> | done <n> | del <n> | list | clear",
  async run({ args, text, sessionId, sender, reply, config }) {
    const key = `${sessionId}|${sender}`;
    const list = store.getIn("todos", key, []);
    const a = (args[0] || "list").toLowerCase();
    const n = parseInt(args[1], 10);

    if (a === "add") {
      const t = text.replace(/^add\s*/i, "").trim().slice(0, 200);
      if (!t) return reply(`Usage: ${config.prefix}todo add <task>`);
      if (list.length >= 50) return reply("Your list is full (50). Finish or delete some tasks.");
      store.setIn("todos", key, [...list, { t, done: false }]);
      return reply(`Added as #${list.length + 1}.`);
    }
    if (a === "done" || a === "undone") {
      if (!(n >= 1 && n <= list.length)) return reply(`Use: todo ${a} <number>`);
      list[n - 1].done = a === "done";
      store.setIn("todos", key, list);
      return reply(a === "done" ? "Nice, marked as done ✅" : "Marked as not done.");
    }
    if (a === "del") {
      if (!(n >= 1 && n <= list.length)) return reply("Use: todo del <number>");
      store.setIn("todos", key, list.filter((_, i) => i !== n - 1));
      return reply("Deleted.");
    }
    if (a === "clear") {
      store.setIn("todos", key, list.filter((x) => !x.done));
      return reply("Cleared your finished tasks.");
    }
    const open = list.filter((x) => !x.done).length;
    reply(list.length ? `✅ *To-do* (${open} open)\n\n${list.map((x, i) => `${i + 1}. ${x.done ? "✅" : "⬜"} ${x.t}`).join("\n")}` : `Nothing to do. Add one: ${config.prefix}todo add call mum`);
  },
};
