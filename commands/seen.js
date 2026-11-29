const receipts = require("../lib/receipts");
const { getContext, digits } = require("../lib/utils");

module.exports = {
  name: "seen",
  aliases: ["readby"],
  category: "tools",
  desc: "Who has read a message you sent (reply to it)",
  ownerOnly: true,
  async run({ sock, jid, m, reply }) {
    const ctx = getContext(m);
    if (!ctx?.stanzaId) return reply("Reply to a message sent from this account (yours or the bot's).");
    const r = receipts.get(ctx.stanzaId);
    if (!r) {
      return reply(
        "No receipts recorded for that message. Receipts only arrive for messages sent from this account, after the bot started, and only from people with read receipts on."
      );
    }
    const readers = r.read.slice(0, 40);
    const text =
      `👀 Read by ${r.read.length}, delivered to ${r.delivered.length}` +
      (readers.length ? `\n\n${readers.map((j) => `@${digits(j)}`).join("\n")}` : "");
    await sock.sendMessage(jid, { text, mentions: readers }, { quoted: m });
  },
};
