const { askAI, useQuota, limitMessage } = require("../lib/ai");
const { speak } = require("../lib/tts");

module.exports = {
  name: "voice",
  category: "ai",
  cooldown: 5,
  desc: "Ask the AI and get the answer as a voice note",
  async run({ sock, m, jid, text, reply, config, sessionId }) {
    if (!config.groqKey) return reply("AI is not configured. Set GROQ_API_KEY.");
    if (!text) return reply(`Usage: ${config.prefix}voice <question>`);
    if (!useQuota(sessionId).ok) return reply(limitMessage());
    const answer = await askAI([{ role: "user", content: text }], {
      system: "Answer in under 50 words, plain text, no lists, no markdown, no emoji.",
    });
    const audio = await speak(answer.slice(0, 450));
    await sock.sendMessage(jid, { audio, mimetype: "audio/ogg; codecs=opus", ptt: true }, { quoted: m });
  },
};
