const config = require("../config");
const store = require("./store");
const theme = require("./theme");
const boot = require("./boot");
const vault = require("./crypto");
const access = require("./access");
const handler = require("./handler");

function features(id) {
  const out = [];
  const on = (key, label) => store.getIn(key, id, false) && out.push(label);
  on("antidelete", "anti-delete");
  on("autoread", "auto-read");
  on("autotype", "auto-type");
  on("autorecord", "auto-record");
  on("alwaysonline", "always-online");
  on("anticall", "anti-call");
  on("pmpermit", "PM permit");
  on("autoview", "auto-view status");
  on("autolike", "auto-like status");
  if (store.getIn("autobio", id, null)) out.push("auto-bio");
  if (store.getIn("away", id, null)) out.push("away reply");
  if (store.getIn("shop", id, {}).on) out.push("shop");
  return out;
}

// kind: "paired" | "restarted" | "alive"
function card(kind, id) {
  const p = config.prefix;
  const { time, date } = theme.clock();
  const downtime = boot.info.downtimeMs > 120e3 ? ` · was offline ~${boot.pretty(boot.info.downtimeMs)}` : "";
  const headline = {
    paired: "🔗 *PAIRED SUCCESSFULLY* ⟫ welcome aboard!",
    restarted: `🟢 *BACK ONLINE* ⟫ restart complete${downtime}`,
    alive: "🟢 *ONLINE* ⟫ all systems running",
    repaired: "🛠️ *REPAIRED* ⟫ encryption sessions were reset. Send *.ping* to test.",
  }[kind];

  const storage = config.databaseUrl ? (vault.enabled() ? "Neon 🔒 encrypted" : "Neon Postgres") : "Local files";
  const grant = access.info(id);
  const feat = features(id);
  const commands = new Set(handler.commands.values()).size;

  const rows = [
    theme.row("Number", `+${id}`),
    theme.row("Time", `${time} · ${date}`),
    theme.row("Prefix", p),
    theme.row("Commands", commands),
    theme.row("Mode", store.get(`mode:${id}`, "public") === "self" ? "Self (only you)" : "Public"),
    theme.row("Storage", storage),
    kind !== "alive" && kind !== "repaired" && boot.info.count ? theme.row("Start", `#${boot.info.count}`) : null,
    grant && grant.until > Date.now() && id !== config.ownerNumber
      ? theme.row("Access", `until ${new Date(grant.until).toDateString()}`)
      : null,
  ].filter(Boolean);

  return [
    theme.banner(),
    "",
    headline,
    "",
    ...rows,
    "",
    `◈ *Active:* ${feat.length ? feat.join(" · ") : "none yet"}`,
    "",
    theme.RULE,
    kind === "paired"
      ? `💡 Start here: *${p}menu* · *${p}ping* · *${p}alive*\n🛠️ Try *${p}autotype on* or *${p}alwaysonline on*`
      : `✧ Send *${p}menu* to explore ✧`,
  ].join("\n");
}

// Message to yourself when the bot is paired or comes back after a restart
async function send(sock, id, kind) {
  if (!config.startupMessage || store.getIn("startmsgoff", id, false)) return;
  if (kind === "restarted" && Date.now() - store.getIn("lastStartMsg", id, 0) < 3 * 60e3) return; // restart loops
  store.setIn("lastStartMsg", id, Date.now());
  const jid = `${id}@s.whatsapp.net`;
  const text = card(kind, id);
  if (config.menuImage) {
    try {
      await sock.sendMessage(jid, { image: { url: config.menuImage }, caption: text });
      return;
    } catch {}
  }
  await sock.sendMessage(jid, { text });
}

module.exports = { card, send };
