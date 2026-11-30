const { getTargets } = require("../lib/utils");

module.exports = {
  name: "creategroup",
  aliases: ["newgroup"],
  category: "group",
  desc: "Create a group: creategroup Name @user1 @user2",
  ownerOnly: true,
  async run({ sock, m, args, reply, config }) {
    const members = getTargets(m, args);
    const name = args.filter((a) => !a.startsWith("@") && !/^\+?\d{8,}$/.test(a)).join(" ").trim();
    if (!name || !members.length) return reply(`Usage: ${config.prefix}creategroup My Group @user1 @user2`);
    const g = await sock.groupCreate(name, members);
    let link = "";
    try {
      link = `\nInvite: https://chat.whatsapp.com/${await sock.groupInviteCode(g.id)}`;
    } catch {}
    reply(`Group "${name}" created.${link}`);
  },
};
