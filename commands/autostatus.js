const store = require("../lib/store");

module.exports = {
  name: "autostatus",
  category: "auto",
  desc: "Auto view or like contacts' statuses: autostatus view|like on|off",
  ownerOnly: true,
  async run({ args, reply, sessionId, config }) {
    const what = (args[0] || "").toLowerCase();
    const v = (args[1] || "").toLowerCase();
    if (!["view", "like"].includes(what) || !["on", "off"].includes(v)) {
      const view = store.getIn("autoview", sessionId, false) ? "ON" : "OFF";
      const like = store.getIn("autolike", sessionId, false) ? "ON" : "OFF";
      return reply(`View: ${view}, Like: ${like}\nUse: ${config.prefix}autostatus view|like on|off`);
    }
    store.setIn(what === "view" ? "autoview" : "autolike", sessionId, v === "on" ? true : undefined);
    reply(`Auto ${what} ${v === "on" ? "enabled" : "disabled"}.`);
  },
};
