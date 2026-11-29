const games = require("../lib/games");
module.exports = { name: "dare", category: "games", desc: "A random dare", async run({ reply }) { reply(`😈 *Dare*\n\n${games.dare()}`); } };
