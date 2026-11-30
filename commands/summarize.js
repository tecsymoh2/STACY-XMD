const chatlog = require("../lib/chatlog");
const store = require("../lib/store");
const { askAI, useQuota, limitMessage } = require("../lib/ai");
const { getGroupContext } = require("../lib/utils");
const { UserError } = require("../lib/errors");

module.exports = {
  name: "summarize",
  aliases: ["recap", "tldr"],
  category: "ai",
  desc: "AI recap of recent group chat: summarize [count] | summarize on|off (admins)",
  cooldown: 20,
  groupOnly: true,
  async run({ sock, jid, args, senderJid, isOwner, sessionId, reply, config }) {
    const a = (args[0] || "").toLowerCase();

    if (a === "on" || a === "off") {
      const g = await getGroupContext(sock, jid, senderJid);
      if (!g.isAdmin && !isOwner) return reply("Only group admins can switch this.");
      store.toggle("summarize", jid, a === "on");
      if (a === "off") chatlog.clear(jid);
      return reply(
        a === "on"
          ? "Summaries ON. I now keep the last 300 text messages of this group in memory only (never saved to disk or database, and cleared on restart or when switched off)."
          : "Summaries OFF. The kept messages were erased."
      );
    }

    if (!config.groqKey) throw new UserError("AI is not configured. Set GROQ_API_KEY.");
    if (!store.has("summarize", jid)) return reply(`Summaries are off here. An admin can turn them on with ${config.prefix}summarize on`);
    const n = Math.min(Math.max(parseInt(a, 10) || 100, 10), 200);
    const msgs = chatlog.get(jid, n);
    if (msgs.length < 5) return reply("Not enough messages yet. I only see messages sent after summaries were switched on.");
    if (!useQuota(sessionId).ok) return reply(limitMessage());

    const transcript = msgs.map((x) => `${x.name}: ${x.text}`).join("\n").slice(-12000);
    const out = await askAI([{ role: "user", content: transcript }], {
      system: "Summarize this WhatsApp group conversation in 5 to 8 short bullet points. Mention who said or decided what when useful. Use the same language as the chat. Plain text only.",
    });
    reply(`📝 *Recap of the last ${msgs.length} messages*\n\n${out}`);
  },
};
