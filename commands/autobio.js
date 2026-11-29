const store = require("../lib/store");
const renderBio = require("../lib/bio");

module.exports = {
  name: "autobio",
  category: "auto",
  desc: "Keep your About updated: autobio on <text with {time} {date} {uptime}> | off",
  ownerOnly: true,
  async run({ sock, args, reply, sessionId, config }) {
    const sub = (args[0] || "").toLowerCase();
    if (sub === "off") {
      store.setIn("autobio", sessionId, undefined);
      return reply("Auto-bio off.");
    }
    if (sub === "on") {
      const tpl = args.slice(1).join(" ") || "Online ⚡ {time} | {date}";
      store.setIn("autobio", sessionId, tpl);
      await sock.updateProfileStatus(renderBio(tpl));
      return reply(`Auto-bio on (updates every 10 minutes):\n${renderBio(tpl)}`);
    }
    reply(`Auto-bio is ${store.getIn("autobio", sessionId, null) ? "ON" : "OFF"}.\nUse: ${config.prefix}autobio on <text with {time} {date} {uptime}> | off`);
  },
};
