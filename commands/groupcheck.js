const { UserError } = require("../lib/errors");

module.exports = {
  name: "groupcheck",
  aliases: ["linkinfo"],
  category: "group",
  desc: "Preview a group from its invite link",
  async run({ sock, text, reply, config }) {
    const code = (text.match(/chat\.whatsapp\.com\/([A-Za-z0-9]+)/) || [])[1];
    if (!code) return reply(`Usage: ${config.prefix}groupcheck https://chat.whatsapp.com/XXXX`);
    let info;
    try {
      info = await sock.groupGetInviteInfo(code);
    } catch {
      throw new UserError("That link is invalid or expired.");
    }
    const created = info.creation ? new Date(info.creation * 1000).toDateString() : "unknown";
    reply(`*${info.subject}*\nMembers: ${info.size}\nCreated: ${created}\n\n${info.desc || "No description"}`);
  },
};
