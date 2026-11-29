const store = require("../lib/store");

module.exports = {
  name: "rsvp",
  aliases: ["going"],
  category: "community",
  desc: "Answer the group event: rsvp yes|maybe|no",
  groupOnly: true,
  async run({ jid, args, sender, reply, config }) {
    const ev = store.getIn("events", jid, null);
    if (!ev) return reply("There is no open event in this group.");
    const v = (args[0] || "").toLowerCase();
    const map = { yes: "yes", y: "yes", maybe: "maybe", no: "no", n: "no" };
    if (!map[v]) return reply(`Use: ${config.prefix}rsvp yes|maybe|no`);
    ev.rsvps[sender] = map[v];
    store.setIn("events", jid, ev);
    const n = Object.values(ev.rsvps).filter((x) => x === "yes").length;
    reply(`Got it: ${map[v]}. ${n} going so far for *${ev.title}*.`);
  },
};
