const { getTargets, digits } = require("../lib/utils");

const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

module.exports = {
  name: "ship",
  category: "games",
  desc: "Love-meter for two people: ship @a @b (or just @a)",
  groupOnly: true,
  async run({ sock, jid, m, args, senderJid, reply }) {
    const t = getTargets(m, args);
    const [a, b] = t.length >= 2 ? t : [senderJid, t[0]];
    if (!b) return reply("Mention someone to ship with.");
    const pair = [digits(a), digits(b)].sort().join("|");
    const pct = hash(pair) % 101;
    const bar = "█".repeat(Math.round(pct / 10)) + "░".repeat(10 - Math.round(pct / 10));
    const verdict = pct > 80 ? "Soulmates! 💍" : pct > 55 ? "Good match 💕" : pct > 30 ? "Maybe friends 🙂" : "Not likely 😅";
    await sock.sendMessage(jid, { text: `💘 @${digits(a)} + @${digits(b)}\n\n${bar} ${pct}%\n${verdict}`, mentions: [a, b] }, { quoted: m });
  },
};
