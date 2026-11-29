const ORDER = ["general", "ai", "media", "fun", "games", "tools", "profile", "group", "channels", "business", "auto", "finance", "owner"];
const ICON = {
  general: "🏠", ai: "🤖", media: "🖼️", fun: "🎲", tools: "🧰",
  group: "👥", auto: "⚙️", finance: "💰", owner: "👑",
  profile: "👤", games: "🎮", channels: "📢", business: "🛍️",
};

const uptime = () => {
  const s = Math.floor(process.uptime());
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${d ? d + "d " : ""}${h}h ${m}m`;
};

module.exports = {
  name: "menu",
  aliases: ["help", "commands"],
  category: "general",
  desc: "Show all commands (menu <category> for one section)",
  async run({ sock, m, jid, args, config, commands }) {
    const unique = [...new Set(commands.values())];
    const groups = {};
    for (const c of unique) (groups[c.category || "general"] ||= []).push(c);

    const only = (args[0] || "").toLowerCase();
    const cats = ORDER.filter((c) => groups[c]).concat(Object.keys(groups).filter((c) => !ORDER.includes(c)));
    const shown = only && groups[only] ? [only] : cats;

    const now = new Date();
    const time = now.toLocaleTimeString("en-GB", { timeZone: config.timezone, hour: "2-digit", minute: "2-digit" });
    const date = now.toLocaleDateString("en-GB", { timeZone: config.timezone, weekday: "short", day: "numeric", month: "short" });

    let out =
      `╭━━━〔 *${config.botName}* 〕━━━╮\n` +
      `┃ 👤 User: ${m.pushName || "friend"}\n` +
      `┃ 🕒 ${time} · ${date}\n` +
      `┃ ⚡ Uptime: ${uptime()}\n` +
      `┃ 📦 Commands: ${unique.length}\n` +
      `┃ 🔰 Prefix: ${config.prefix}\n` +
      `╰━━━━━━━━━━━━━━━━━━━━╯\n`;

    for (const cat of shown) {
      out += `\n╭─「 ${ICON[cat] || "📌"} *${cat.toUpperCase()}* 」\n`;
      for (const c of groups[cat].sort((a, b) => a.name.localeCompare(b.name))) {
        out += `│ ➤ ${config.prefix}${c.name} - ${c.desc}\n`;
      }
      out += `╰──────────────\n`;
    }
    if (shown.length > 1) out += `\nTip: ${config.prefix}menu <category> shows one section.`;

    if (config.menuImage) {
      try {
        return await sock.sendMessage(jid, { image: { url: config.menuImage }, caption: out }, { quoted: m });
      } catch {}
    }
    const card = config.menuLink
      ? {
          externalAdReply: {
            title: config.botName,
            body: "Tap for more",
            sourceUrl: config.menuLink,
            mediaType: 1,
            renderLargerThumbnail: false,
          },
        }
      : undefined;
    await sock.sendMessage(jid, { text: out, contextInfo: card }, { quoted: m });
  },
};
