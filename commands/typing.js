const store = require("../lib/store");

module.exports = {
  name: "typing",
  category: "auto",
  desc: "Show 'typing...' or 'recording...' while the bot works: typing on|recording|off",
  ownerOnly: true,
  async run({ args, reply, sessionId, config }) {
    const v = (args[0] || "").toLowerCase();
    if (v === "on") store.setIn("typing", sessionId, "composing");
    else if (v === "recording") store.setIn("typing", sessionId, "recording");
    else if (v === "off") store.setIn("typing", sessionId, undefined);
    else {
      const cur = store.getIn("typing", sessionId, null);
      return reply(`Indicator: ${cur ? (cur === "composing" ? "typing" : "recording") : "off"}\nUse: ${config.prefix}typing on|recording|off`);
    }
    reply(`Indicator set to ${v}.`);
  },
};
