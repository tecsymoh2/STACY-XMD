const store = require("../lib/store");
const persona = require("../lib/persona");
const { getGroupContext } = require("../lib/utils");

module.exports = {
  name: "persona",
  category: "ai",
  desc: "Change how the AI talks here: persona teacher|funny|pirate|coach|business|swahili | set <text> | reset",
  async run({ sock, jid, args, text, isGroup, senderJid, isOwner, reply, config }) {
    const a = (args[0] || "").toLowerCase();
    if (!a || a === "list") {
      const cur = store.getIn("persona", jid, null);
      return reply(`Current: ${cur ? (persona.PRESETS[cur] ? cur : "custom") : "default"}\nPresets: ${Object.keys(persona.PRESETS).join(", ")}\nUse: ${config.prefix}persona <preset> | set <your own instructions> | reset`);
    }
    if (isGroup && !isOwner) {
      const g = await getGroupContext(sock, jid, senderJid);
      if (!g.isAdmin) return reply("Only group admins can change the persona here.");
    }
    if (a === "reset") {
      store.setIn("persona", jid, undefined);
      return reply("Persona reset to default.");
    }
    if (a === "set") {
      const t = text.replace(/^set\s*/i, "").trim().slice(0, 400);
      if (!t) return reply(`Usage: ${config.prefix}persona set <how the AI should behave>`);
      store.setIn("persona", jid, t);
      return reply("Custom persona saved.");
    }
    if (!persona.PRESETS[a]) return reply(`Unknown preset. Choose: ${Object.keys(persona.PRESETS).join(", ")}`);
    store.setIn("persona", jid, a);
    reply(`Persona set to ${a}. It applies to ${config.prefix}ai and the chatbot in this chat.`);
  },
};
