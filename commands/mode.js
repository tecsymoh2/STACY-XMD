const store = require("../lib/store");

module.exports = {
  name: "mode",
  category: "owner",
  desc: "Public or self mode (self = only you)",
  ownerOnly: true,
  async run({ args, reply, sessionId }) {
    const v = (args[0] || "").toLowerCase();
    if (v !== "public" && v !== "self") {
      return reply(`Mode is ${store.get(`mode:${sessionId}`, "public")}. Use: mode public|self`);
    }
    store.set(`mode:${sessionId}`, v);
    reply(`Mode set to ${v}.`);
  },
};
