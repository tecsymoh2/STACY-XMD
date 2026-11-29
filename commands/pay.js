const mpesa = require("../lib/mpesa");
const { UserError } = require("../lib/errors");

module.exports = {
  name: "pay",
  category: "finance",
  desc: "Send an M-Pesa STK push: pay 07XXXXXXXX 100 [reference]",
  ownerOnly: true,
  async run({ m, jid, args, sessionId, reply, config }) {
    if (!mpesa.enabled()) throw new UserError("M-Pesa is not configured on the server.");
    // Payments use the server's Daraja credentials, so only the main owner account may trigger them
    if (!config.ownerNumber || sessionId !== config.ownerNumber) {
      throw new UserError("Payments are only available on the main owner account.");
    }
    const [phoneArg, amountArg, ...ref] = args;
    const phone = mpesa.normalizePhone(phoneArg);
    const amount = Math.round(Number(amountArg));
    if (!phone || !(amount >= 1 && amount <= 150000)) {
      return reply(`Usage: ${config.prefix}pay 07XXXXXXXX 100 [reference]\n(1 - 150000 KES)`);
    }
    const by = m.key.participant || (m.key.fromMe ? `${sessionId}@s.whatsapp.net` : jid);
    await mpesa.stkPush({ phone, amount, reference: ref.join(" ") || "Payment", session: sessionId, jid, by });
    reply(`📲 Payment prompt sent to ${phone} for KES ${amount}. I'll message you here when it completes.`);
  },
};
