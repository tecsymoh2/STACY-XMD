const config = require("../config");
const store = require("./store");
const stats = require("./stats");
const logbuf = require("./logbuf");
const access = require("./access");
const mpesa = require("./mpesa");
const { digits } = require("./utils");

function parts() {
  const f = new Intl.DateTimeFormat("en-CA", {
    timeZone: config.timezone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date());
  const g = (t) => f.find((p) => p.type === t).value;
  return { date: `${g("year")}-${g("month")}-${g("day")}`, hm: `${g("hour")}:${g("minute")}`, dm: `${g("day")}-${g("month")}` };
}
const mins = (hm) => {
  const [h, m] = hm.split(":").map(Number);
  return h * 60 + m;
};

const fmtUptime = () => {
  const s = Math.floor(process.uptime());
  return `${Math.floor(s / 86400)}d ${Math.floor((s % 86400) / 3600)}h ${Math.floor((s % 3600) / 60)}m`;
};

async function ownerSock(ctx) {
  const owner = config.ownerNumber;
  return owner ? { sock: ctx.getSock(owner), jid: `${owner}@s.whatsapp.net` } : {};
}

async function health(ctx) {
  const { sock, jid } = await ownerSock(ctx);
  if (!sock) return false;
  const snap = stats.snapshot();
  const linked = await ctx.listLinked();
  const online = linked.filter((n) => ctx.getSock(n)).length;
  const grants = access.list();
  const soon = grants.filter((g) => !g.expired && g.until > Date.now() && g.until - Date.now() < 3 * 864e5).length;
  let db = "local files";
  if (ctx.pool) {
    try {
      const r = await ctx.pool.query("select pg_total_relation_size('stacy_wa_auth') as a, pg_database_size(current_database()) as t");
      db = `${(r.rows[0].a / 1048576).toFixed(1)} MB logins/settings · ${(r.rows[0].t / 1048576).toFixed(0)} MB whole database`;
    } catch {
      db = "unavailable";
    }
  }
  const text =
    `📊 *${config.botName} daily report*\n\n` +
    `Uptime: ${fmtUptime()}\nNumbers online: ${online}/${linked.length}\n` +
    `Messages: ${snap.totals.messages} · Commands: ${snap.totals.commands} (since restart)\n` +
    `Errors since last report: ${logbuf.takeErrorCount()}\n` +
    `Memory: ${Math.round(process.memoryUsage().rss / 1048576)} MB\nStorage: ${db}\n` +
    (grants.length ? `Paid/granted access: ${grants.length} (${soon} ending within 3 days)\n` : "") +
    `Disabled commands: ${store.get("disabledCmds", []).length}`;
  await sock.sendMessage(jid, { text });
  return true;
}

async function totals(ctx) {
  if (!mpesa.enabled()) return true;
  const { sock, jid } = await ownerSock(ctx);
  if (!sock) return false;
  const today = parts().date;
  const day = (t) => new Date(t + 3 * 3600e3).toISOString().slice(0, 10);
  const paid = Object.values(store.section("payments")).filter((p) => p.status === "paid" && p.paidAt && day(p.paidAt) === today);
  const sum = paid.reduce((n, p) => n + Number(p.paidAmount ?? p.amount), 0);
  const failed = Object.values(store.section("payments")).filter((p) => p.status === "failed" && day(p.at) === today).length;
  await sock.sendMessage(jid, {
    text: paid.length || failed
      ? `💰 *Today's takings*\nKES ${sum.toLocaleString("en-US")} from ${paid.length} payment(s)${failed ? `\n${failed} payment(s) failed or were cancelled` : ""}`
      : "💰 No M-Pesa payments today.",
  });
  return true;
}

async function birthdays(ctx) {
  const today = parts().dm;
  for (const [group, session] of Object.entries(store.section("birthdayon"))) {
    const sock = ctx.getSock(session);
    if (!sock) continue;
    const people = Object.entries(store.getIn("birthdays", group, {})).filter(([, d]) => d === today).map(([u]) => `${u}@s.whatsapp.net`);
    if (!people.length) continue;
    await sock
      .sendMessage(group, { text: `🎂 Happy birthday ${people.map((p) => "@" + digits(p)).join(" ")}! 🎉🎈`, mentions: people })
      .catch(() => {});
  }
  return true;
}

const daily = [
  { name: "health", at: () => config.healthTime, run: health },
  { name: "birthdays", at: () => config.birthdayTime, run: birthdays },
  { name: "totals", at: () => config.totalsTime, run: totals },
];
const every = [
  { name: "access", ms: 10 * 60e3, last: 0, run: (c) => access.tick(c.getSock, c.unlink) },
  { name: "mpesa", ms: 60e3, last: 0, run: (c) => mpesa.reconcile(c.getSock) },
  { name: "heartbeat", ms: 5 * 60e3, last: 0, run: () => store.set("heartbeat", Date.now()) },
];

async function tick(ctx) {
  const { date, hm } = parts();
  for (const j of daily) {
    const at = j.at();
    if (!/^\d{1,2}:\d{2}$/.test(at) || store.getIn("jobsLast", j.name, "") === date || mins(hm) < mins(at)) continue;
    if (mins(hm) - mins(at) > 180) {
      store.setIn("jobsLast", j.name, date); // missed the window (bot was down)
      continue;
    }
    try {
      if ((await j.run(ctx)) !== false) store.setIn("jobsLast", j.name, date);
    } catch (e) {
      console.error(`[job ${j.name}]`, e.message);
    }
  }
  for (const e of every) {
    if (Date.now() - e.last < e.ms) continue;
    e.last = Date.now();
    try {
      await e.run(ctx);
    } catch (err) {
      console.error(`[job ${e.name}]`, err.message);
    }
  }
}

function start(ctx) {
  setInterval(() => tick(ctx).catch((e) => console.error("[jobs]", e.message)), 60 * 1000).unref();
}

module.exports = { start, parts, health, totals };
