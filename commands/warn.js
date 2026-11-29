const { getTargets, isAdminJid } = require("../lib/utils");
const { addWarn } = require("../lib/moderation");

module.exports = {
  name: "warn",
  category: "group",
  desc: "Warn a member (mention or reply); kicks at the limit",
  groupOnly: true,
  adminOnly: true,
  async run({ sock, jid, m, args, group, reply }) {
    const targets = getTargets(m, args);
    if (!targets.length) return reply("Mention or reply to the person to warn.");
    const reason =
      args.filter((a) => !a.startsWith("@") && !/^\+?\d{8,}$/.test(a)).join(" ") || "rule violation";
    for (const t of targets) {
      if (isAdminJid(group, t)) {
        await reply("I won't warn an admin.");
        continue;
      }
      await addWarn(sock, jid, t, reason, group);
    }
  },
};
