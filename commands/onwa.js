module.exports = {
  name: "onwa",
  aliases: ["checknumber"],
  category: "profile",
  desc: "Check which numbers are on WhatsApp: onwa 2547... 2547...",
  async run({ sock, args, reply, config }) {
    const nums = args.map((a) => a.replace(/\D/g, "")).filter((n) => n.length >= 8).slice(0, 20);
    if (!nums.length) return reply(`Usage: ${config.prefix}onwa 2547XXXXXXXX [more numbers]`);
    const res = (await sock.onWhatsApp(...nums)) || [];
    const lines = nums.map((n) => {
      const hit = res.find((r) => (r.jid || "").startsWith(n));
      return `${hit?.exists ? "✅" : "❌"} ${n}`;
    });
    reply(lines.join("\n"));
  },
};
