const { transcribe, useQuota, limitMessage } = require("../lib/ai");
const { getTarget, downloadMedia } = require("../lib/utils");

module.exports = {
  name: "transcribe",
  aliases: ["stt"],
  category: "ai",
  cooldown: 5,
  desc: "Turn a voice note into text (reply to it)",
  async run({ sock, m, reply, config, sessionId }) {
    if (!config.groqKey) return reply("AI is not configured. Set GROQ_API_KEY.");
    const target = getTarget(m);
    if (!target.message?.audioMessage) return reply("Reply to a voice note or audio message.");
    if (!useQuota(sessionId).ok) return reply(limitMessage());
    const text = await transcribe(await downloadMedia(sock, target));
    reply(text.trim() || "I couldn't hear any speech.");
  },
};
