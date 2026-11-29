const coins = require("../lib/coins");

module.exports = {
  name: "richest",
  aliases: ["coinboard"],
  category: "community",
  desc: "Coin leaderboard",
  async run({ sock, jid, m, sessionId, reply }) {
    const top = coins.top(sessionId, 10);
    if (!top.length) return reply("Nobody has coins yet. Try daily or play a game!");
    const medals = ["🥇", "🥈", "🥉"];
    await sock.sendMessage(jid, {
      text: `🪙 *Richest*\n\n${top.map(([u, c], i) => `${medals[i] || `${i + 1}.`} @${u} - ${c}`).join("\n")}`,
      mentions: top.map(([u]) => `${u}@s.whatsapp.net`),
    }, { quoted: m });
  },
};
