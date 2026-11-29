const { askAI, useQuota, limitMessage } = require("../lib/ai");

module.exports = {
  name: "ai",
  aliases: ["ask", "gpt"],
  category: "ai",
  desc: "Ask the AI a question",
  async run({ text, reply, config, sessionId }) {
    if (!config.groqKey) return reply("AI is not configured. Set GROQ_API_KEY.");
    if (!text) return reply(`Usage: ${config.prefix}ai <question>`);
    if (!useQuota(sessionId).ok) return reply(limitMessage());
    reply(await askAI([{ role: "user", content: text }]));
  },
};
