const { UserError } = require("../lib/errors");

module.exports = {
  name: "collections",
  category: "business",
  desc: "List catalog collections (yours, or collections 2547XXXXXXXX)",
  async run({ sock, args, sessionId, reply }) {
    const num = (args[0] || sessionId).replace(/\D/g, "");
    let res;
    try {
      res = await sock.getCollections(`${num}@s.whatsapp.net`, 10);
    } catch {
      throw new UserError("I couldn't read those collections.");
    }
    const cols = res?.collections || [];
    if (!cols.length) return reply("No collections found.");
    reply(cols.map((c) => `• ${c.name} (${c.products?.length ?? 0} products)`).join("\n"));
  },
};
