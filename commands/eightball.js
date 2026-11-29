const games = require("../lib/games");

module.exports = {
  name: "8ball",
  aliases: ["eightball"],
  category: "games",
  desc: "Ask the magic 8-ball a question",
  async run({ text, reply, config }) {
    if (!text) return reply(`Usage: ${config.prefix}8ball Will I pass my exam?`);
    reply(`🎱 ${games.ball()}`);
  },
};
