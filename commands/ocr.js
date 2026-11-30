const sharp = require("sharp");
const { askVision, useQuota, limitMessage } = require("../lib/ai");
const { getTarget, mediaType, downloadMedia } = require("../lib/utils");

module.exports = {
  name: "ocr",
  aliases: ["readtext"],
  category: "ai",
  desc: "Read the text in a photo (reply to the image)",
  cooldown: 10,
  async run({ sock, m, reply, config, sessionId }) {
    if (!config.groqKey) return reply("AI is not configured. Set GROQ_API_KEY.");
    const target = getTarget(m);
    if (mediaType(target) !== "image") return reply("Reply to a photo with ocr.");
    if (!useQuota(sessionId).ok) return reply(limitMessage());
    const jpeg = await sharp(await downloadMedia(sock, target))
      .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 85 })
      .toBuffer();
    reply(await askVision(jpeg, "Transcribe all the text visible in this image exactly as written, keeping line breaks. If there is no text, say 'No text found'. Output only the text."));
  },
};
