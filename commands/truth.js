const games = require("../lib/games");
module.exports = { name: "truth", category: "games", desc: "A random truth question", async run({ reply }) { reply(`🫢 *Truth*\n\n${games.truth()}`); } };
