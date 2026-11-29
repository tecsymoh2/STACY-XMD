const store = require("../lib/store");

module.exports = {
  name: "presence",
  category: "auto",
  desc: "Set online status: presence online|offline | presence always on|off",
  ownerOnly: true,
  async run({ sock, args, reply, sessionId, config }) {
    const [a, b] = args.map((x) => x.toLowerCase());
    if (a === "online" || a === "offline") {
      await sock.sendPresenceUpdate(a === "online" ? "available" : "unavailable");
      return reply(`Presence set to ${a}.`);
    }
    if (a === "always" && (b === "on" || b === "off")) {
      store.setIn("alwaysonline", sessionId, b === "on" ? true : undefined);
      return reply(`Always-online ${b === "on" ? "enabled (refreshes every ~25s)" : "disabled"}.`);
    }
    reply(`Use: ${config.prefix}presence online|offline | always on|off`);
  },
};
