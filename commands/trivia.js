const games = require("../lib/games");

module.exports = {
  name: "trivia",
  aliases: ["quiz"],
  category: "games",
  desc: "A trivia question. Answer with A, B, C or D",
  async run({ sock, m, jid, sessionId }) {
    await games.triviaStart(sock, m, jid, sessionId);
  },
};
