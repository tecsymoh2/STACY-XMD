const store = require("../lib/store");

module.exports = {
  name: "orderdone",
  category: "business",
  desc: "Mark an order as done and tell the customer: orderdone <id>",
  ownerOnly: true,
  async run({ sock, args, sessionId, reply, config }) {
    const o = store.getIn("orders", String(parseInt(args[0], 10)), null);
    if (!o || o.session !== sessionId) return reply(`Usage: ${config.prefix}orderdone <order number>`);
    o.status = "done";
    store.setIn("orders", String(o.id), o);
    await sock.sendMessage(o.jid, { text: `✅ Your order #${o.id} is ready. Thank you for shopping with us!` }).catch(() => {});
    reply(`Order #${o.id} marked done and the customer was told.`);
  },
};
