const store = require("../lib/store");
const { digits } = require("../lib/utils");

module.exports = {
  name: "approve",
  aliases: ["allow"],
  category: "auto",
  desc: "Let someone DM you (in their chat, or approve 2547XXXXXXXX)",
  ownerOnly: true,
  async run({ jid, args, isGroup, sessionId, reply }) {
    const num = (args[0] || "").replace(/\D/g, "") || (isGroup ? "" : digits(jid));
    if (num.length < 8) return reply("Use it in their private chat, or: approve 2547XXXXXXXX");
    const list = store.getIn("pmapproved", sessionId, []);
    if (!list.includes(num)) store.setIn("pmapproved", sessionId, [...list, num]);
    store.setIn("pmwarn", `${sessionId}|${num}`, undefined);
    reply(`Approved ${num}.`);
  },
};
