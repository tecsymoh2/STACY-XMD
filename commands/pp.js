const { getTargets } = require("../lib/utils");
const { UserError } = require("../lib/errors");

module.exports = {
  name: "pp",
  aliases: ["avatar"],
  category: "profile",
  desc: "Get someone's profile photo (mention, reply, or number)",
  async run({ sock, m, jid, args, senderJid }) {
    const target = getTargets(m, args)[0] || senderJid;
    let url;
    try {
      url = await sock.profilePictureUrl(target, "image");
    } catch {
      throw new UserError("No profile photo, or they hide it from me.");
    }
    await sock.sendMessage(jid, { image: { url }, caption: `@${target.split("@")[0]}`, mentions: [target] }, { quoted: m });
  },
};
