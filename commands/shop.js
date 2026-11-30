const store = require("../lib/store");
const shop = require("../lib/shop");

module.exports = {
  name: "shop",
  category: "business",
  desc: "Run an order bot: shop on|off | add Name | price | remove <n> | list | clear",
  ownerOnly: true,
  async run({ args, text, sessionId, reply, config }) {
    const sh = { on: false, items: [], ...shop.shopOf(sessionId) };
    const a = (args[0] || "list").toLowerCase();
    const p = config.prefix;
    const save = () => store.setIn("shop", sessionId, sh);

    if (a === "on" || a === "off") {
      if (a === "on" && !sh.items.length) return reply(`Add items first: ${p}shop add Chapati | 30`);
      sh.on = a === "on";
      save();
      return reply(a === "on"
        ? "Shop is ON. Customers who message you *menu*, *order* or *shop* get the menu and can order with item numbers. (Customers skip the PM permit.)"
        : "Shop is OFF.");
    }
    if (a === "add") {
      const [name, price] = text.replace(/^add\s*/i, "").split("|").map((s) => s.trim());
      const n = parseInt((price || "").replace(/[^\d]/g, ""), 10);
      if (!name || !(n >= 1)) return reply(`Usage: ${p}shop add Chapati | 30`);
      if (sh.items.length >= 40) return reply("Menu is full (40 items).");
      sh.items.push({ name: name.slice(0, 60), price: n });
      save();
      return reply(`Added #${sh.items.length}: ${name} - KES ${n}`);
    }
    if (a === "remove") {
      const n = parseInt(args[1], 10);
      if (!(n >= 1 && n <= sh.items.length)) return reply(`Usage: ${p}shop remove <number>`);
      const [gone] = sh.items.splice(n - 1, 1);
      if (!sh.items.length) sh.on = false;
      save();
      return reply(`Removed ${gone.name}.`);
    }
    if (a === "clear") {
      store.setIn("shop", sessionId, undefined);
      return reply("Shop menu cleared.");
    }
    reply(sh.items.length ? `${sh.on ? "🟢 ON" : "⚪ OFF"}\n\n${shop.menuText(sh).split("\n\nReply")[0]}` : `No items yet. Add one: ${p}shop add Chapati | 30`);
  },
};
