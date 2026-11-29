const store = require("../lib/store");

module.exports = {
  name: "anticall",
  category: "auto",
  desc: "Reject calls and reply with a message: anticall on [text] | off",
  ownerOnly: true,
  async run({ args, reply, sessionId, config }) {
    const sub = (args[0] || "").toLowerCase();
    if (sub === "off") {
      store.setIn("anticall", sessionId, undefined);
      return reply("Anti-call off.");
    }
    if (sub === "on") {
      const msg = args.slice(1).join(" ") || "I can't take calls right now. Please send a text message instead.";
      store.setIn("anticall", sessionId, msg);
      return reply(`Anti-call on. Callers get:\n\n${msg}`);
    }
    reply(`Anti-call is ${store.getIn("anticall", sessionId, null) ? "ON" : "OFF"}.\nUse: ${config.prefix}anticall on [message] | off`);
  },
};
