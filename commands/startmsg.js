const store = require("../lib/store");
const startup = require("../lib/startup");

module.exports = {
  name: "startmsg",
  aliases: ["startupmsg"],
  category: "auto",
  desc: "Message to yourself when paired or back online: startmsg on|off|test",
  ownerOnly: true,
  async run({ sock, jid, m, args, sessionId, reply, config }) {
    const v = (args[0] || "").toLowerCase();
    if (v === "on" || v === "off") {
      store.setIn("startmsgoff", sessionId, v === "off" ? true : undefined);
      return reply(v === "on" ? "Startup message ON. You'll get a card when the bot is paired or comes back after a restart." : "Startup message OFF.");
    }
    if (v === "test") {
      return sock.sendMessage(jid, { text: startup.card("restarted", sessionId) }, { quoted: m });
    }
    reply(`Startup message is ${store.getIn("startmsgoff", sessionId, false) ? "OFF" : "ON"}.\nUse: ${config.prefix}startmsg on|off|test`);
  },
};
