const { UserError } = require("../lib/errors");

module.exports = {
  name: "community",
  category: "group",
  desc: "Communities: community create <name> | community list",
  ownerOnly: true,
  async run({ sock, args, reply, config }) {
    const sub = (args[0] || "").toLowerCase();
    try {
      if (sub === "create") {
        const name = args.slice(1).join(" ").trim();
        if (!name) return reply(`Usage: ${config.prefix}community create <name>`);
        const c = await sock.communityCreate(name, `${name} community`);
        return reply(`Community created: ${c?.subject || name}`);
      }
      if (sub === "list") {
        const all = Object.values((await sock.communityFetchAllParticipating()) || {});
        return reply(all.length ? all.map((c) => `• ${c.subject}`).join("\n") : "No communities.");
      }
    } catch (e) {
      console.error("[community]", e.message);
      throw new UserError("Communities are not available for this account or version.");
    }
    reply(`Use: ${config.prefix}community create <name> | list`);
  },
};
