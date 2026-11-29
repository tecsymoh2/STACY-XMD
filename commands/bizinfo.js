const { getTargets } = require("../lib/utils");
const { UserError } = require("../lib/errors");

module.exports = {
  name: "bizinfo",
  aliases: ["business"],
  category: "business",
  desc: "Show a business profile (mention, reply, or number)",
  async run({ sock, m, args, senderJid, reply }) {
    const target = getTargets(m, args)[0] || senderJid;
    let p;
    try {
      p = await sock.getBusinessProfile(target);
    } catch {
      throw new UserError("I couldn't read that business profile.");
    }
    if (!p) return reply("That number has no business profile.");
    const hours = p.business_hours?.config
      ? Object.entries(p.business_hours.config).map(([d, h]) => `${d}: ${h.open_time ?? ""}-${h.close_time ?? ""}`).join("\n")
      : "";
    reply(
      [
        p.description && `📝 ${p.description}`,
        p.category && `🏷️ ${p.category}`,
        p.address && `📍 ${p.address}`,
        p.email && `✉️ ${p.email}`,
        p.website?.length && `🌐 ${p.website.join(", ")}`,
        hours && `🕒\n${hours}`,
      ].filter(Boolean).join("\n") || "No details shared."
    );
  },
};
