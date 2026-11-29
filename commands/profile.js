const sharp = require("sharp");
const { getTarget, mediaType, downloadMedia } = require("../lib/utils");

module.exports = {
  name: "profile",
  category: "profile",
  desc: "Change this account's profile: profile name|bio <text> | profile photo (reply to image)",
  ownerOnly: true,
  async run({ sock, m, args, sessionId, reply, config }) {
    const sub = (args[0] || "").toLowerCase();
    const text = args.slice(1).join(" ").trim();
    const me = `${sessionId}@s.whatsapp.net`;

    if (sub === "name" && text) {
      await sock.updateProfileName(text);
      return reply("Name updated.");
    }
    if (sub === "bio" && text) {
      await sock.updateProfileStatus(text);
      return reply("About updated.");
    }
    if (sub === "photo") {
      const target = getTarget(m);
      if (mediaType(target) !== "image") return reply("Reply to an image with: profile photo");
      const img = await sharp(await downloadMedia(sock, target))
        .resize(640, 640, { fit: "cover" })
        .jpeg({ quality: 85 })
        .toBuffer();
      await sock.updateProfilePicture(me, img);
      return reply("Profile photo updated.");
    }
    reply(`Use:\n${config.prefix}profile name <text>\n${config.prefix}profile bio <text>\n${config.prefix}profile photo (reply to an image)`);
  },
};
