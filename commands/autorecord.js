const store = require("../lib/store");

module.exports = {
  name: "autorecord",
  aliases: ["autorecording"],
  category: "auto",
  desc: "Show 'recording audio...' when someone messages you: autorecord on|off",
  ownerOnly: true,
  async run({ args, reply, sessionId }) {
    const v = (args[0] || "").toLowerCase();
    if (v !== "on" && v !== "off") {
      return reply(`Auto-recording is ${store.getIn("autorecord", sessionId, false) ? "ON" : "OFF"}. Use: autorecord on|off`);
    }
    store.setIn("autorecord", sessionId, v === "on" ? true : undefined);
    reply(v === "on" ? "Auto-recording ON. People see 'recording audio...' for a few seconds after they message you." : "Auto-recording OFF.");
  },
};
