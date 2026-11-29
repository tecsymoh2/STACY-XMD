module.exports = {
  name: "revoke",
  aliases: ["resetlink"],
  category: "group",
  desc: "Cancel the old invite link and make a new one",
  groupOnly: true, adminOnly: true, botAdmin: true,
  async run({ sock, jid, reply }) {
    const code = await sock.groupRevokeInvite(jid);
    reply(`Old link cancelled.\nNew link: https://chat.whatsapp.com/${code}`);
  },
};
