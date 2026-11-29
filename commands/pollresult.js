const msgStore = require("../lib/msgstore");
const polls = require("../lib/polls");
const { getContext } = require("../lib/utils");

module.exports = {
  name: "pollresult",
  aliases: ["votes"],
  category: "tools",
  desc: "Show poll votes (reply to the poll, or latest poll here)",
  async run({ sock, jid, m, reply }) {
    const id = getContext(m)?.stanzaId || polls.last(jid);
    if (!id) return reply("No poll found in this chat.");
    const text = polls.summary(id, msgStore.get({ remoteJid: jid, id }), sock.user?.id);
    reply(text || "I can't show results for that poll. Only polls created by the bot since it last started are tracked.");
  },
};
