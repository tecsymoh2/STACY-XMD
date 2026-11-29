const store = require("../lib/store");

module.exports = {
  name: "banlist",
  category: "owner",
  desc: "Show who is banned from your bot",
  ownerOnly: true,
  async run({ sessionId, reply }) {
    const list = store.getIn("banned", sessionId, []);
    reply(list.length ? `Banned (${list.length}):\n${list.join("\n")}` : "Nobody is banned.");
  },
};
