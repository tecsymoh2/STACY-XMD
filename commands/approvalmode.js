module.exports = {
  name: "approvalmode",
  category: "group",
  desc: "Require admin approval to join: approvalmode on|off",
  groupOnly: true, adminOnly: true, botAdmin: true,
  async run({ sock, jid, args, reply, config }) {
    const v = (args[0] || "").toLowerCase();
    if (v !== "on" && v !== "off") return reply(`Use: ${config.prefix}approvalmode on|off`);
    await sock.groupJoinApprovalMode(jid, v);
    reply(`Join approval ${v === "on" ? "required" : "not required"}.`);
  },
};
