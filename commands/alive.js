const startup = require("../lib/startup");

module.exports = {
  name: "alive",
  category: "general",
  desc: "Show that the bot is running",
  async run({ sock, m, jid, sessionId }) {
    await sock.sendMessage(jid, { text: startup.card("alive", sessionId) }, { quoted: m });
  },
};
