const store = require("../lib/store");

module.exports = {
  name: "autotype",
  aliases: ["autotyping"],
  category: "auto",
  desc: "Show 'typing...' in chats when someone messages you: autotype on|off",
  ownerOnly: true,
  async run({ args, reply, sessionId }) {
    const v = (args[0] || "").toLowerCase();
    if (v !== "on" && v !== "off") {
      return reply(`Auto-typing is ${store.getIn("autotype", sessionId, false) ? "ON" : "OFF"}. Use: autotype on|off`);
    }
    store.setIn("autotype", sessionId, v === "on" ? true : undefined);
    reply(v === "on" ? "Auto-typing ON. People see 'typing...' for a few seconds after they message you.\n(If autorecord is also on, 'recording...' wins.)" : "Auto-typing OFF.");
  },
};
