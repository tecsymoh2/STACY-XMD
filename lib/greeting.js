const store = require("./store");

function makeGreeting({ name, section, msgSection, defaultMsg, desc }) {
  return {
    name,
    category: "group",
    desc,
    groupOnly: true,
    adminOnly: true,
    async run({ jid, args, reply, config }) {
      const sub = (args[0] || "").toLowerCase();
      if (sub === "on" || sub === "off") {
        store.toggle(section, jid, sub === "on");
        return reply(`${name} message ${sub === "on" ? "enabled" : "disabled"}.`);
      }
      if (sub === "set") {
        const msg = args.slice(1).join(" ");
        if (!msg) return reply(`Usage: ${config.prefix}${name} set <text>\nPlaceholders: {user} {group} {count}`);
        store.setIn(msgSection, jid, msg);
        return reply("Message saved.");
      }
      reply(
        `${name} is ${store.has(section, jid) ? "ON" : "OFF"}.\n` +
          `Use: ${config.prefix}${name} on|off|set <text>\n` +
          `Placeholders: {user} {group} {count}\n\nCurrent:\n${store.getIn(msgSection, jid, defaultMsg)}`
      );
    },
  };
}

makeGreeting.DEFAULTS = {
  welcome: "👋 Welcome {user} to *{group}*! You are member #{count}.",
  goodbye: "👋 {user} left *{group}*. Goodbye!",
};

module.exports = makeGreeting;
