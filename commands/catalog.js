const { UserError } = require("../lib/errors");

module.exports = {
  name: "catalog",
  aliases: ["products"],
  category: "business",
  desc: "List a WhatsApp Business catalog (yours, or catalog 2547XXXXXXXX)",
  async run({ sock, args, sessionId, reply }) {
    const num = (args[0] || sessionId).replace(/\D/g, "");
    let res;
    try {
      res = await sock.getCatalog({ jid: `${num}@s.whatsapp.net`, limit: 15 });
    } catch (e) {
      console.error("[catalog]", e.message);
      throw new UserError("I couldn't read that catalog. The number must be a WhatsApp Business account with products.");
    }
    const items = res?.products || [];
    if (!items.length) return reply("No products found.");
    const lines = items.map((p, i) => {
      const price = p.price ? ` - ${p.price / 1000} ${p.currency || ""}` : "";
      return `${i + 1}. ${p.name}${price}`;
    });
    reply(`🛍️ *Catalog (${num})*\n\n${lines.join("\n")}`);
  },
};
