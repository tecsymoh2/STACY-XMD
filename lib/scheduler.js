const store = require("./store");
const config = require("../config");
const { digits } = require("./utils");

let getSock = null;

const list = () => store.get("reminders", []);

function localNow() {
  return new Date(new Date().toLocaleString("en-US", { timeZone: config.timezone }));
}

// Next time (ms since epoch) that the wall clock in the configured timezone shows hh:mm
function nextAt(hh, mm) {
  const now = localNow();
  const t = new Date(now);
  t.setHours(hh, mm, 0, 0);
  let diff = t - now;
  if (diff <= 0) diff += 86400000;
  return Date.now() + diff;
}

// Understands: "10m text", "1h30m text", "at 18:30 text", "18:30 text", "daily 08:00 text"
function parseWhen(args) {
  const a = [...args];
  let repeat = null;
  if (a[0] && a[0].toLowerCase() === "daily") {
    repeat = "daily";
    a.shift();
  }
  if (a[0] && a[0].toLowerCase() === "at") a.shift();
  const first = a[0] || "";

  let m = first.match(/^(\d{1,2}):(\d{2})$/);
  if (m) {
    const hh = +m[1];
    const mm = +m[2];
    if (hh > 23 || mm > 59) return null;
    a.shift();
    return { at: nextAt(hh, mm), repeat, hh, mm, rest: a.join(" ") };
  }
  if (!repeat && /^(\d+[dhms])+$/i.test(first)) {
    const unit = { d: 864e5, h: 36e5, m: 6e4, s: 1e3 };
    let ms = 0;
    for (const [, n, u] of first.matchAll(/(\d+)([dhms])/gi)) ms += +n * unit[u.toLowerCase()];
    if (ms < 10000 || ms > 365 * 864e5) return null;
    a.shift();
    return { at: Date.now() + ms, repeat: null, rest: a.join(" ") };
  }
  return null;
}

function fmt(at) {
  return new Date(at).toLocaleString("en-GB", {
    timeZone: config.timezone,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function add(item) {
  const id = store.get("reminderSeq", 0) + 1;
  store.set("reminderSeq", id);
  const items = list();
  items.push({ ...item, id });
  store.set("reminders", items);
  return id;
}

const forChat = (session, jid) => list().filter((r) => r.session === session && r.jid === jid);
const countFor = (session) => list().filter((r) => r.session === session).length;

function remove(id) {
  const items = list();
  const i = items.findIndex((r) => r.id === id);
  if (i < 0) return false;
  items.splice(i, 1);
  store.set("reminders", items);
  return true;
}

async function tick() {
  const now = Date.now();
  const items = list();
  let changed = false;

  for (const it of [...items]) {
    if (it.at > now) continue;
    const sock = getSock && getSock(it.session);
    if (!sock) {
      if (now - it.at > 7 * 864e5) {
        items.splice(items.indexOf(it), 1);
        changed = true;
      }
      continue;
    }
    try {
      if (it.kind === "remind") {
        await sock.sendMessage(it.jid, {
          text: `⏰ Reminder for @${digits(it.by)}: ${it.text}`,
          mentions: [it.by],
        });
      } else if (it.kind === "unmute") {
        await sock.groupSettingUpdate(it.jid, "not_announcement");
        await sock.sendMessage(it.jid, { text: "🔓 The group is open again." });
      } else if (it.kind === "pollresult") {
        const msgStore = require("./msgstore");
        const polls = require("./polls");
        const text = polls.summary(it.pollId, msgStore.get({ remoteJid: it.jid, id: it.pollId }), sock.user?.id);
        await sock.sendMessage(it.jid, { text: text ? `⏱️ Poll closed\n\n${text}` : "Poll results are no longer available." });
      } else {
        await sock.sendMessage(it.jid, { text: it.text });
      }
    } catch (e) {
      console.error("[scheduler]", e.message);
    }
    if (it.repeat === "daily") it.at = nextAt(it.hh, it.mm);
    else items.splice(items.indexOf(it), 1);
    changed = true;
  }
  if (changed) store.set("reminders", items);
}

function start(sockGetter) {
  getSock = sockGetter;
  setInterval(() => tick().catch((e) => console.error("[scheduler]", e.message)), 15000);
}

module.exports = { start, parseWhen, fmt, add, remove, forChat, countFor, list };
