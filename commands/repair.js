const sessions = require("../lib/sessions");

module.exports = {
  name: "repair",
  aliases: ["fixmsg", "fixwaiting"],
  category: "auto",
  desc: "Fix 'Waiting for this message': resets encryption sessions and reconnects",
  ownerOnly: true,
  async run({ reply, sessionId }) {
    await reply("🛠️ Resetting the encryption sessions. I'll reconnect in a few seconds and send you a confirmation card. Your login and settings stay.");
    // run after this reply is out, because the connection is restarted
    setTimeout(() => {
      sessions.repair(sessionId).catch((e) => console.error(`[repair ${sessionId}]`, e.message));
    }, 1500);
  },
};
