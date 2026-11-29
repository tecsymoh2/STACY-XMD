module.exports = {
  name: "unlock",
  category: "group",
  desc: "Everyone can edit group info",
  groupOnly: true, adminOnly: true, botAdmin: true,
  async run({ sock, jid, reply }) {
    await sock.groupSettingUpdate(jid, "unlocked");
    reply("Everyone can edit group info.");
  },
};
