const store = require("../lib/store");

module.exports = {
  name: "autoread",
  category: "auto",
  desc: "Mark incoming messages as read (on/off)",
  ownerOnly: true,
  async run({ args, reply, sessionId }) {
    const v = (args[0] || "").toLowerCase();
    if (v !== "on" && v !== "off") {
      return reply(`Auto-read is ${store.getIn("autoread", sessionId, false) ? "ON" : "OFF"}. Use: autoread on|off`);
    }
    store.setIn("autoread", sessionId, v === "on" ? true : undefined);
    reply(`Auto-read ${v === "on" ? "enabled" : "disabled"}.`);
  },
};
