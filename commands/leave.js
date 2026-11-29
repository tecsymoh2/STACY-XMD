module.exports = {
  name: "leave",
  category: "group",
  desc: "Make the bot leave this group",
  groupOnly: true,
  ownerOnly: true,
  async run({ sock, jid, reply }) {
    await reply("Goodbye 👋");
    await sock.groupLeave(jid);
  },
};
