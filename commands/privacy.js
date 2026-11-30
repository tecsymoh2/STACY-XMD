module.exports = {
  name: "privacy",
  category: "profile",
  desc: "View or change privacy: privacy lastseen|photo|status|online|receipts|groups <value>",
  ownerOnly: true,
  async run({ sock, args, reply, config }) {
    const [what, value] = args.map((a) => a.toLowerCase());
    if (!what) {
      const p = await sock.fetchPrivacySettings(true);
      const lines = Object.entries(p || {}).map(([k, v]) => `${k}: ${v}`);
      return reply(
        `${lines.join("\n") || "No data"}\n\nChange with:\n${config.prefix}privacy lastseen all|contacts|contact_blacklist|none\n${config.prefix}privacy photo|status all|contacts|contact_blacklist|none\n${config.prefix}privacy online all|match_last_seen\n${config.prefix}privacy receipts all|none\n${config.prefix}privacy groups all|contacts|contact_blacklist\n${config.prefix}privacy calls all|known\n${config.prefix}privacy messages all|contacts`
      );
    }
    const four = ["all", "contacts", "contact_blacklist", "none"];
    const three = ["all", "contacts", "contact_blacklist"];
    const ops = {
      lastseen: [four, (v) => sock.updateLastSeenPrivacy(v)],
      photo: [four, (v) => sock.updateProfilePicturePrivacy(v)],
      status: [four, (v) => sock.updateStatusPrivacy(v)],
      online: [["all", "match_last_seen"], (v) => sock.updateOnlinePrivacy(v)],
      receipts: [["all", "none"], (v) => sock.updateReadReceiptsPrivacy(v)],
      groups: [three, (v) => sock.updateGroupsAddPrivacy(v)],
      calls: [["all", "known"], (v) => sock.updateCallPrivacy(v)],
      messages: [["all", "contacts"], (v) => sock.updateMessagesPrivacy(v)],
    };
    const op = ops[what];
    if (!op || !op[0].includes(value)) return reply(`Allowed for ${what}: ${op ? op[0].join(", ") : "lastseen, photo, status, online, receipts, groups, calls, messages"}`);
    try {
      await op[1](value);
    } catch {
      return reply("That privacy setting isn't available on this WhatsApp version.");
    }
    reply(`${what} privacy set to ${value}.`);
  },
};
