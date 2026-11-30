const fs = require("fs");
const path = require("path");
const config = require("../config");
const store = require("./store");
const stats = require("./stats");
const { UserError } = require("./errors");
const { getText, digits, getGroupContext } = require("./utils");
const { runPassive } = require("./passive");
const activity = require("./activity");
const chatlog = require("./chatlog");
const rl = require("./ratelimit");

const commands = new Map();

function loadCommands() {
  commands.clear();
  const dir = path.join(__dirname, "..", "commands");
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".js"))) {
    const cmd = require(path.join(dir, file));
    commands.set(cmd.name, cmd);
    for (const alias of cmd.aliases || []) commands.set(alias, cmd);
  }
  console.log(`[STACY XMD] Loaded ${new Set(commands.values()).size} commands`);
}

async function handleMessage(sock, m, ctx = {}) {
  const sessionId = ctx.sessionId || "main";
  const ownerNumber = ctx.ownerNumber || config.ownerNumber;

  const jid = m.key.remoteJid;
  if (!jid || jid === "status@broadcast") return;

  const isGroup = jid.endsWith("@g.us");
  const senderJid = m.key.participant || jid;
  const sender = digits(senderJid);
  const isOwner = m.key.fromMe || (ownerNumber && sender === ownerNumber);
  const text = getText(m).trim();

  // Bans (per number and global) and silenced members
  if (!isOwner) {
    if (store.get("globalbans", []).includes(sender)) return;
    if (store.getIn("banned", sessionId, []).includes(sender)) return;
    if (isGroup) {
      const key = `${jid}|${sender}`;
      const until = store.getIn("silenced", key, 0);
      if (until > Date.now()) {
        sock.sendMessage(jid, { delete: m.key }).catch(() => {});
        return;
      }
      if (until) store.setIn("silenced", key, undefined);
    }
  }
  if (isGroup && !m.key.fromMe) activity.add(jid, sender);

  if (!text.startsWith(config.prefix)) {
    if (isGroup && text) chatlog.record(jid, m.pushName || sender, text);
    return runPassive(sock, m, { jid, isGroup, senderJid, isOwner, text, sessionId });
  }

  const [name, ...args] = text.slice(config.prefix.length).trim().split(/\s+/);
  const cmd = commands.get((name || "").toLowerCase());
  if (!cmd) return;

  const reply = (t) => sock.sendMessage(jid, { text: t }, { quoted: m });

  if (store.get(`mode:${sessionId}`, "public") === "self" && !isOwner) return;
  if (store.get("disabledCmds", []).includes(cmd.name) && sessionId !== config.ownerNumber) {
    return reply("This command has been disabled by the administrator.");
  }
  if (cmd.ownerOnly && !isOwner) return reply("Owner only command.");

  if (isGroup && store.getIn("groupdisabled", jid, []).includes(cmd.name) && !isOwner) {
    const g = await getGroupContext(sock, jid, senderJid).catch(() => null);
    if (!g?.isAdmin) return reply("This command is turned off in this group.");
  }

  if (!isOwner) {
    const ok = rl.hit(`u|${sessionId}|${sender}`, config.rateUser, 10000) && rl.hit(`s|${sessionId}`, config.rateSession, 60000);
    if (!ok) {
      if (rl.hit(`w|${sessionId}|${sender}`, 1, 10000)) await reply("⏳ Slow down a little.");
      return;
    }
    if (cmd.cooldown && !rl.hit(`c|${cmd.name}|${sessionId}|${sender}`, 1, cmd.cooldown * 1000)) {
      return reply(`⏳ Please wait ${cmd.cooldown}s before using ${config.prefix}${cmd.name} again.`);
    }
  }

  let group = null;
  try {
    if (cmd.groupOnly || cmd.adminOnly || cmd.botAdmin) {
      if (!isGroup) return reply("This command works in groups only.");
      group = await getGroupContext(sock, jid, senderJid);
      if (cmd.adminOnly && !group.isAdmin && !isOwner) {
        return reply("Only group admins can use this.");
      }
      if (cmd.botAdmin && !group.isBotAdmin) {
        return reply("Make me a group admin first.");
      }
    }

    stats.command(sessionId, cmd.name);
    const presence = store.getIn("typing", sessionId, null);
    if (presence) sock.sendPresenceUpdate(presence, jid).catch(() => {});
    await cmd.run({
      sock, m, jid, sender, senderJid, args,
      text: args.join(" "),
      isOwner, isGroup, group, config, commands, reply,
      sessionId, ownerNumber,
    });
    if (presence) sock.sendPresenceUpdate("paused", jid).catch(() => {});
  } catch (err) {
    console.error(`[${cmd.name}]`, err);
    await reply(err instanceof UserError ? err.message : "Something went wrong.");
  }
}

module.exports = { loadCommands, handleMessage, commands };
