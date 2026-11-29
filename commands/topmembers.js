const activity = require("../lib/activity");
const { digits } = require("../lib/utils");

module.exports = {
  name: "topmembers",
  aliases: ["top", "leaderboard"],
  category: "group",
  desc: "Most active members (counted since the bot joined)",
  groupOnly: true,
  async run({ sock, jid, m, args, reply }) {
    const n = Math.min(Math.max(parseInt(args[0], 10) || 10, 3), 25);
    const top = activity.top(jid, n);
    if (!top.length) return reply("No activity recorded yet.");
    const medals = ["🥇", "🥈", "🥉"];
    const lines = top.map(([user, count], i) => `${medals[i] || `${i + 1}.`} @${user} - ${count}`);
    await sock.sendMessage(
      jid,
      { text: `🏆 *Top members*\n(${activity.total(jid)} messages counted)\n\n${lines.join("\n")}`, mentions: top.map(([u]) => `${u}@s.whatsapp.net`) },
      { quoted: m }
    );
  },
};
