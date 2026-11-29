const sharp = require("sharp");
const { getTarget, mediaType, downloadMedia } = require("../lib/utils");

module.exports = {
  name: "setpp",
  category: "group",
  desc: "Change the group photo (reply to an image)",
  groupOnly: true, adminOnly: true, botAdmin: true,
  async run({ sock, m, jid, reply }) {
    const target = getTarget(m);
    if (mediaType(target) !== "image") return reply("Reply to an image with setpp.");
    const img = await sharp(await downloadMedia(sock, target))
      .resize(640, 640, { fit: "cover" })
      .jpeg({ quality: 85 })
      .toBuffer();
    await sock.updateProfilePicture(jid, img);
    reply("Group photo updated.");
  },
};
