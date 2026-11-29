const store = require("../lib/store");

module.exports = {
  name: "antispam",
  category: "group",
  desc: "Warn members who flood the chat (on/off)",
  groupOnly: true,
  adminOnly: true,
  async run({ jid, args, reply }) {
    const v = (args[0] || "").toLowerCase();
    if (v !== "on" && v !== "off") {
      return reply(`Anti-spam is ${store.has("antispam", jid) ? "ON" : "OFF"}. Use: antispam on|off`);
    }
    store.toggle("antispam", jid, v === "on");
    reply(`Anti-spam ${v === "on" ? "enabled" : "disabled"}.`);
  },
};
