const store = require("../lib/store");

module.exports = {
  name: "away",
  category: "auto",
  desc: "Auto-reply in private chats: away on <message> | away off",
  ownerOnly: true,
  async run({ args, reply, sessionId, config }) {
    const sub = (args[0] || "").toLowerCase();
    if (sub === "off") {
      store.setIn("away", sessionId, undefined);
      return reply("Away reply turned off.");
    }
    if (sub === "on") {
      const msg = args.slice(1).join(" ") || "I'm away right now and will reply when I'm back.";
      store.setIn("away", sessionId, msg);
      return reply(`Away reply on. It answers once per person every 6 hours:\n\n${msg}`);
    }
    const cur = store.getIn("away", sessionId, null);
    reply(`Away reply is ${cur ? "ON" : "OFF"}.\nUse: ${config.prefix}away on <message> | off`);
  },
};
