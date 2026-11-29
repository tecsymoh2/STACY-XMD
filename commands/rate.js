const { UserError } = require("../lib/errors");

let cache = { t: 0, rates: null };

async function rates() {
  if (cache.rates && Date.now() - cache.t < 3600e3) return cache.rates;
  const res = await fetch("https://open.er-api.com/v6/latest/USD");
  const j = await res.json().catch(() => null);
  if (!j?.rates) throw new UserError("Couldn't get exchange rates right now.");
  cache = { t: Date.now(), rates: j.rates };
  return j.rates;
}

module.exports = {
  name: "rate",
  aliases: ["convert", "fx"],
  category: "tools",
  desc: "Currency rates: rate usd kes [amount]",
  async run({ args, reply, config }) {
    const [from, to, amt] = [(args[0] || "").toUpperCase(), (args[1] || "").toUpperCase(), parseFloat(args[2] || "1")];
    if (!/^[A-Z]{3}$/.test(from) || !/^[A-Z]{3}$/.test(to) || !(amt > 0)) {
      return reply(`Usage: ${config.prefix}rate usd kes 50`);
    }
    const r = await rates();
    if (!r[from] || !r[to]) throw new UserError("I don't know one of those currency codes.");
    const unit = r[to] / r[from];
    const fmt = (n) => n.toLocaleString("en-US", { maximumFractionDigits: n < 1 ? 4 : 2 });
    reply(`💱 ${fmt(amt)} ${from} = *${fmt(amt * unit)} ${to}*\n(1 ${from} = ${fmt(unit)} ${to})`);
  },
};
