const { askAI, useQuota, limitMessage } = require("../lib/ai");
const persona = require("../lib/persona");

module.exports = {
  name: "ai",
  aliases: ["ask", "gpt"],
  category: "ai",
  cooldown: 5,
  desc: "Ask the AI a question",
  async run({ jid, text, reply, config, sessionId }) {
    if (!config.groqKey) return reply("AI is not configured. Set GROQ_API_KEY.");
    if (!text) return reply(`Usage: ${config.prefix}ai <question>`);
    if (!useQuota(sessionId).ok) return reply(limitMessage());
    reply(await askAI([{ role: "user", content: text }], { system: persona.systemFor(jid) }));
  },
};
