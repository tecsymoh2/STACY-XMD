const games = require("../lib/games");
const { getTargets } = require("../lib/utils");

module.exports = {
  name: "tictactoe",
  aliases: ["ttt"],
  category: "games",
  desc: "Play tic-tac-toe: tictactoe (vs bot) | tictactoe @friend | tictactoe stop",
  async run({ sock, m, jid, args, senderJid, sessionId, reply }) {
    if ((args[0] || "").toLowerCase() === "stop") {
      return reply(games.stopTtt(jid) ? "Game ended." : "No game is running here.");
    }
    const opponent = getTargets(m, args)[0];
    const r = games.startTtt(jid, senderJid, opponent && opponent !== senderJid ? opponent : null, sessionId);
    await sock.sendMessage(jid, { text: r.text, mentions: r.mentions }, { quoted: m });
  },
};
