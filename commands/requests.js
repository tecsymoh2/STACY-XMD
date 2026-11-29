const { digits } = require("../lib/utils");

module.exports = {
  name: "requests",
  aliases: ["joinrequests"],
  category: "group",
  desc: "Join requests: requests | requests approve|reject all|<number>",
  groupOnly: true, adminOnly: true, botAdmin: true,
  async run({ sock, jid, args, reply, config }) {
    const list = (await sock.groupRequestParticipantsList(jid)) || [];
    const sub = (args[0] || "").toLowerCase();

    if (!sub) {
      if (!list.length) return reply("No pending join requests.");
      return reply(
        `Pending (${list.length}):\n${list.slice(0, 30).map((r) => digits(r.jid)).join("\n")}\n\n${config.prefix}requests approve all | reject all | approve <number>`
      );
    }
    if (sub !== "approve" && sub !== "reject") return reply(`Use: ${config.prefix}requests approve|reject all|<number>`);

    const which = (args[1] || "").toLowerCase();
    let jids = [];
    if (which === "all") jids = list.map((r) => r.jid);
    else {
      const n = which.replace(/\D/g, "");
      jids = list.filter((r) => digits(r.jid) === n).map((r) => r.jid);
    }
    if (!jids.length) return reply("No matching requests.");
    await sock.groupRequestParticipantsUpdate(jid, jids, sub);
    reply(`${sub === "approve" ? "Approved" : "Rejected"} ${jids.length} request(s).`);
  },
};
