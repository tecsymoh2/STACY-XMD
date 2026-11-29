module.exports = {
  name: "staff",
  aliases: ["admins", "adminlist"],
  category: "group",
  desc: "Mention all group admins",
  groupOnly: true,
  async run({ sock, jid, m, text, group }) {
    const admins = group.participants.filter((p) => p.admin);
    const ids = admins.map((p) => p.id);
    const lines = admins.map((p) => `${p.admin === "superadmin" ? "👑" : "🛡️"} @${p.id.split("@")[0]}`);
    await sock.sendMessage(
      jid,
      { text: `*${text || "Group admins"}* (${admins.length})\n\n${lines.join("\n")}`, mentions: ids },
      { quoted: m }
    );
  },
};
