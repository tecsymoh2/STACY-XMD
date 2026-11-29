const store = require("../lib/store");

module.exports = {
  name: "pmpermit",
  category: "auto",
  desc: "Warn and block strangers who DM you: pmpermit on|off|max <n>|msg <text>",
  ownerOnly: true,
  async run({ args, reply, sessionId, config }) {
    const sub = (args[0] || "").toLowerCase();
    if (sub === "on" || sub === "off") {
      store.setIn("pmpermit", sessionId, sub === "on" ? true : undefined);
      return reply(
        sub === "on"
          ? "PM permit ON. Unknown numbers get warnings, then are blocked. People you message first are approved automatically. Use approve <number> for others. (Careful: customers who message you first will be warned too.)"
          : "PM permit OFF."
      );
    }
    if (sub === "max") {
      const n = parseInt(args[1], 10);
      if (!(n >= 1 && n <= 10)) return reply("Use: pmpermit max 1-10");
      store.setIn("pmmax", sessionId, n);
      return reply(`Strangers are blocked after ${n} warnings.`);
    }
    if (sub === "msg") {
      const msg = args.slice(1).join(" ");
      if (!msg) return reply("Use: pmpermit msg <warning text>");
      store.setIn("pmmsg", sessionId, msg);
      return reply("Warning text saved.");
    }
    reply(
      `PM permit is ${store.getIn("pmpermit", sessionId, false) ? "ON" : "OFF"} (max ${store.getIn("pmmax", sessionId, 3)}).\nUse: ${config.prefix}pmpermit on|off|max <n>|msg <text>\n${config.prefix}approve [number] and ${config.prefix}disapprove [number]`
    );
  },
};
