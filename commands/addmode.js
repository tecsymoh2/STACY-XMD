module.exports = {
  name: "addmode",
  category: "group",
  desc: "Who can add members: addmode admins|all",
  groupOnly: true, adminOnly: true, botAdmin: true,
  async run({ sock, jid, args, reply, config }) {
    const v = (args[0] || "").toLowerCase();
    if (v !== "admins" && v !== "all") return reply(`Use: ${config.prefix}addmode admins|all`);
    await sock.groupMemberAddMode(jid, v === "admins" ? "admin_add" : "all_member_add");
    reply(v === "admins" ? "Only admins can add members." : "All members can add members.");
  },
};
