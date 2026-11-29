module.exports = {
  name: "lock",
  category: "group",
  desc: "Only admins can edit group info",
  groupOnly: true, adminOnly: true, botAdmin: true,
  async run({ sock, jid, reply }) {
    await sock.groupSettingUpdate(jid, "locked");
    reply("Group info locked to admins.");
  },
};
