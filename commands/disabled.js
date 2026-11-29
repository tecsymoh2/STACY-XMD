const store = require("../lib/store");

module.exports = {
  name: "disabled",
  category: "group",
  desc: "List commands turned off in this group",
  groupOnly: true,
  async run({ jid, reply, config }) {
    const list = store.getIn("groupdisabled", jid, []);
    reply(list.length ? `Off in this group:\n${list.map((c) => config.prefix + c).join(", ")}` : "No commands are turned off here.");
  },
};
