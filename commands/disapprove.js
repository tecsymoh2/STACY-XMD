const store = require("../lib/store");
const { digits } = require("../lib/utils");

module.exports = {
  name: "disapprove",
  aliases: ["unallow"],
  category: "auto",
  desc: "Remove someone's approval (in their chat, or disapprove 2547XXXXXXXX)",
  ownerOnly: true,
  async run({ jid, args, isGroup, sessionId, reply }) {
    const num = (args[0] || "").replace(/\D/g, "") || (isGroup ? "" : digits(jid));
    if (num.length < 8) return reply("Use it in their private chat, or: disapprove 2547XXXXXXXX");
    store.setIn("pmapproved", sessionId, store.getIn("pmapproved", sessionId, []).filter((n) => n !== num));
    reply(`Approval removed for ${num}.`);
  },
};
