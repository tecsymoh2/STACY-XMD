const store = require("../lib/store");
const scheduler = require("../lib/scheduler");
const { getTargets, digits, isAdminJid } = require("../lib/utils");

module.exports = {
  name: "silence",
  aliases: ["mutemember"],
  category: "group",
  desc: "Delete a member's messages: silence @user [30m|2h]",
  groupOnly: true, adminOnly: true, botAdmin: true,
  async run({ jid, m, args, group, reply }) {
    const targets = getTargets(m, args);
    if (!targets.length) return reply("Mention or reply to the member. Optional: add a time like 30m or 2h.");
    const when = scheduler.parseWhen(args.filter((a) => /^(\d+[dhms])+$/i.test(a)).slice(0, 1));
    const until = when ? when.at : 8.64e15;
    let n = 0;
    for (const t of targets) {
      if (isAdminJid(group, t)) continue;
      store.setIn("silenced", `${jid}|${digits(t)}`, until);
      n++;
    }
    reply(n ? `Silenced ${n} member(s)${when ? ` until ${scheduler.fmt(until)}` : ""}. I'll delete their messages.` : "I won't silence admins.");
  },
};
