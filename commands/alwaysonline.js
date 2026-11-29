const store = require("../lib/store");

module.exports = {
  name: "alwaysonline",
  aliases: ["online"],
  category: "auto",
  desc: "Stay shown as online: alwaysonline on|off",
  ownerOnly: true,
  async run({ sock, args, reply, sessionId }) {
    const v = (args[0] || "").toLowerCase();
    if (v !== "on" && v !== "off") {
      return reply(`Always-online is ${store.getIn("alwaysonline", sessionId, false) ? "ON" : "OFF"}. Use: alwaysonline on|off`);
    }
    store.setIn("alwaysonline", sessionId, v === "on" ? true : undefined);
    await sock.sendPresenceUpdate(v === "on" ? "available" : "unavailable").catch(() => {});
    reply(v === "on" ? "Always-online ON. I refresh your online status every ~25 seconds." : "Always-online OFF.");
  },
};
