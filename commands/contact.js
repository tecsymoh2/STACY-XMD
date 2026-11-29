const { getTargets, digits } = require("../lib/utils");

module.exports = {
  name: "contact",
  aliases: ["vcard"],
  category: "tools",
  desc: "Send a contact card: contact 2547XXXXXXXX [Name]",
  async run({ sock, m, jid, args, reply, config }) {
    const target = getTargets(m, args)[0];
    if (!target) return reply(`Usage: ${config.prefix}contact <number or @mention> [Name]`);
    const num = digits(target);
    const name = args.filter((a) => !/^\+?\d{8,}$/.test(a) && !a.startsWith("@")).join(" ") || `+${num}`;
    const vcard = `BEGIN:VCARD\nVERSION:3.0\nFN:${name}\nTEL;type=CELL;waid=${num}:+${num}\nEND:VCARD`;
    await sock.sendMessage(jid, { contacts: { displayName: name, contacts: [{ vcard }] } }, { quoted: m });
  },
};
