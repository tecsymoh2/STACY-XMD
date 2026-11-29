const store = require("../lib/store");

module.exports = {
  name: "antidelete",
  category: "auto",
  desc: "Send deleted messages to your own chat (on/off)",
  ownerOnly: true,
  async run({ args, reply, sessionId }) {
    const v = (args[0] || "").toLowerCase();
    if (v !== "on" && v !== "off") {
      return reply(`Anti-delete is ${store.getIn("antidelete", sessionId, false) ? "ON" : "OFF"}. Use: antidelete on|off`);
    }
    store.setIn("antidelete", sessionId, v === "on" ? true : undefined);
    reply(
      v === "on"
        ? "Anti-delete on. Messages deleted from now on are sent to your own chat (only messages received while it's on are kept, in memory, for up to 2 hours)."
        : "Anti-delete off."
    );
  },
};
