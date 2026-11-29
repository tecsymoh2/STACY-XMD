const store = require("../lib/store");

module.exports = {
  name: "badword",
  category: "group",
  desc: "Bad-word filter: add/remove/list/clear (warns + deletes)",
  groupOnly: true,
  adminOnly: true,
  async run({ jid, args, reply, config }) {
    const sub = (args[0] || "").toLowerCase();
    const words = store.getIn("badwords", jid, []);
    const word = args.slice(1).join(" ").toLowerCase().trim();

    if (sub === "add" && word) {
      if (!words.includes(word)) words.push(word);
      store.setIn("badwords", jid, words);
      return reply(`Added. Filter has ${words.length} word(s). Make me admin so I can delete messages.`);
    }
    if (sub === "remove" && word) {
      store.setIn("badwords", jid, words.filter((w) => w !== word));
      return reply("Removed.");
    }
    if (sub === "clear") {
      store.setIn("badwords", jid, undefined);
      return reply("Filter cleared.");
    }
    if (sub === "list") return reply(words.length ? `Filtered words:\n${words.join(", ")}` : "No words in the filter.");
    reply(`Use: ${config.prefix}badword add <word> | remove <word> | list | clear`);
  },
};
