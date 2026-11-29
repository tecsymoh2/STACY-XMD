const sharp = require("sharp");
const { askVision, useQuota, limitMessage } = require("../lib/ai");
const { getTarget, mediaType, downloadMedia } = require("../lib/utils");

module.exports = {
  name: "vision",
  aliases: ["see", "describe"],
  category: "ai",
  cooldown: 5,
  desc: "AI looks at an image (reply to it, or add as caption)",
  async run({ sock, m, text, reply, config, sessionId }) {
    if (!config.groqKey) return reply("AI is not configured. Set GROQ_API_KEY.");
    const target = getTarget(m);
    if (mediaType(target) !== "image") {
      return reply(`Reply to an image with ${config.prefix}vision <question>`);
    }
    if (!useQuota(sessionId).ok) return reply(limitMessage());
    const raw = await downloadMedia(sock, target);
    const jpeg = await sharp(raw)
      .resize({ width: 1024, height: 1024, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 80 })
      .toBuffer();
    reply(await askVision(jpeg, text));
  },
};
