const { getTargets } = require("../lib/utils");
const { UserError } = require("../lib/errors");

module.exports = {
  name: "about",
  aliases: ["bio"],
  category: "profile",
  desc: "Get someone's About text (mention, reply, or number)",
  async run({ sock, m, jid, args, senderJid }) {
    const target = getTargets(m, args)[0] || senderJid;
    let res;
    try {
      res = await sock.fetchStatus(target);
    } catch {
      throw new UserError("I couldn't read their About.");
    }
    const first = Array.isArray(res) ? res[0] : res;
    const st = first?.status;
    const text = typeof st === "string" ? st : st?.status;
    await sock.sendMessage(jid, { text: text ? `@${target.split("@")[0]}: ${text}` : "No About text, or it is hidden.", mentions: [target] }, { quoted: m });
  },
};
