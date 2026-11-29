const games = require("../lib/games");

module.exports = {
  name: "hangman",
  aliases: ["guess"],
  category: "games",
  desc: "Word guessing: hangman to start, hangman <letter> to guess, hangman stop",
  async run({ jid, args, senderJid, sessionId, reply }) {
    const a = (args[0] || "").toLowerCase();
    if (a === "stop") return reply(games.hangStop(jid) ? "Game ended." : "No game is running here.");
    if (!a) return reply(games.hangStart(jid, sessionId));
    const out = games.hangGuess(jid, a, senderJid);
    reply(out || "No game is running. Start one with hangman.");
  },
};
