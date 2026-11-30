const store = require("../lib/store");
const { getTargets, digits } = require("../lib/utils");
const { parts } = require("../lib/jobs");

const money = (n) => `KES ${Number(n).toLocaleString("en-US")}`;

function monthTotals(ch, month) {
  const t = {};
  for (const p of ch.payments) if (p.month === month) t[p.u] = (t[p.u] || 0) + p.amt;
  return t;
}

module.exports = {
  name: "chama",
  aliases: ["savings"],
  category: "community",
  desc: "Savings group tracker: chama setup <amount> | paid @user [amount] | status | unpaid | history @user | undo",
  groupOnly: true,
  async run({ sock, m, jid, args, group, isOwner, reply, config }) {
    const a = (args[0] || "status").toLowerCase();
    const month = parts().date.slice(0, 7);
    const ch = store.getIn("chama", jid, null);
    const admin = group.isAdmin || isOwner;
    const rest = args.slice(1);
    const p = config.prefix;

    if (a === "setup") {
      if (!admin) return reply("Only group admins can set this up.");
      const amt = parseInt(rest[0], 10);
      if (!(amt >= 1)) return reply(`Usage: ${p}chama setup <monthly amount>  (e.g. ${p}chama setup 1000)`);
      store.setIn("chama", jid, { amount: amt, payments: ch?.payments || [], excluded: ch?.excluded || [] });
      return reply(`Chama set up: ${money(amt)} per member per month. Record payments with ${p}chama paid @user`);
    }
    if (!ch) return reply(`No chama set up here yet. An admin can start with ${p}chama setup 1000`);

    const people = group.participants.map((x) => digits(x.id)).filter((u) => !ch.excluded.includes(u));
    const totals = monthTotals(ch, month);
    const paidUp = people.filter((u) => (totals[u] || 0) >= ch.amount);
    const unpaid = people.filter((u) => (totals[u] || 0) < ch.amount);
    const tag = (arr) => arr.map((u) => `@${u}`).join(" ");
    const mention = (arr) => arr.map((u) => `${u}@s.whatsapp.net`);

    if (a === "paid" || a === "undo" || a === "exclude" || a === "include") {
      if (!admin) return reply("Only group admins can change records.");
    }

    if (a === "paid") {
      const targets = getTargets(m, rest).map(digits);
      if (!targets.length) return reply(`Usage: ${p}chama paid @user [amount]`);
      const amt = parseInt(rest.find((x) => /^\d{1,7}$/.test(x)) || "", 10) || ch.amount;
      for (const u of targets) ch.payments.push({ u, amt, month, t: Date.now() });
      store.setIn("chama", jid, ch);
      const t2 = monthTotals(ch, month);
      return sock.sendMessage(jid, {
        text: `✅ Recorded ${money(amt)} for ${tag(targets)}.\nThis month: ${targets.map((u) => `@${u} ${money(t2[u] || 0)}/${money(ch.amount)}`).join(", ")}`,
        mentions: mention(targets),
      }, { quoted: m });
    }
    if (a === "undo") {
      const last = ch.payments.pop();
      if (!last) return reply("Nothing to undo.");
      store.setIn("chama", jid, ch);
      return reply(`Removed the last record: ${money(last.amt)} for ${last.u}.`);
    }
    if (a === "exclude" || a === "include") {
      const targets = getTargets(m, rest).map(digits);
      if (!targets.length) return reply(`Usage: ${p}chama ${a} @user`);
      ch.excluded = a === "exclude" ? [...new Set([...ch.excluded, ...targets])] : ch.excluded.filter((u) => !targets.includes(u));
      store.setIn("chama", jid, ch);
      return reply(a === "exclude" ? "Excluded from contributions (e.g. treasurer/admin)." : "Included again.");
    }
    if (a === "history") {
      const target = getTargets(m, rest).map(digits)[0];
      if (!target) return reply(`Usage: ${p}chama history @user`);
      const rows = ch.payments.filter((x) => x.u === target).slice(-6).reverse();
      return reply(rows.length ? `🧾 @${target}\n${rows.map((x) => `${new Date(x.t).toDateString()} - ${money(x.amt)}`).join("\n")}` : "No payments recorded for them.");
    }
    if (a === "unpaid" || a === "remind") {
      if (!unpaid.length) return reply("🎉 Everyone has paid this month!");
      return sock.sendMessage(jid, {
        text: `⏰ *Chama reminder* (${month})\nContribution: ${money(ch.amount)}\n\nStill to pay:\n${unpaid.map((u) => `@${u} (${money(Math.max(ch.amount - (totals[u] || 0), 0))} left)`).join("\n")}`,
        mentions: mention(unpaid),
      }, { quoted: m });
    }

    const collected = Object.values(totals).reduce((x, y) => x + y, 0);
    await sock.sendMessage(jid, {
      text: `💼 *Chama status* (${month})\n\nPer member: ${money(ch.amount)}\nCollected: ${money(collected)} of ${money(ch.amount * people.length)}\n✅ Paid (${paidUp.length}): ${paidUp.length ? tag(paidUp) : "-"}\n⏳ Pending (${unpaid.length}): ${unpaid.length ? tag(unpaid) : "-"}`,
      mentions: mention(people),
    }, { quoted: m });
  },
};
