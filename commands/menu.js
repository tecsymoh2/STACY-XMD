const theme = require("../lib/theme");

const ORDER = ["general", "ai", "media", "fun", "games", "community", "tools", "profile", "group", "channels", "business", "auto", "finance", "owner"];
const ICON = {
  general: "🏠", ai: "🤖", media: "🖼️", fun: "🎲", games: "🎮", community: "🎉", tools: "🧰",
  profile: "👤", group: "👥", channels: "📢", business: "🛍️", auto: "⚙️", finance: "💰", owner: "👑",
};
const ALIAS = { admin: "group", groups: "group", game: "games", money: "finance", shop: "business", bot: "auto", settings: "auto", utilities: "tools", utility: "tools" };
const LIMIT = 3200; // characters per message, well under what WhatsApp handles comfortably

// Split a list of lines into messages that stay under LIMIT
function pages(lines) {
  const out = [];
  let cur = "";
  for (const line of lines) {
    if (cur && cur.length + line.length + 1 > LIMIT) {
      out.push(cur);
      cur = "";
    }
    cur += (cur ? "\n" : "") + line;
  }
  if (cur) out.push(cur);
  return out;
}

module.exports = {
  name: "menu",
  aliases: ["help", "commands"],
  category: "general",
  desc: "All commands (menu <category> for details, menu all for everything)",
  async run({ sock, m, jid, args, config, commands }) {
    const p = config.prefix;
    const unique = [...new Set(commands.values())];
    const groups = {};
    for (const c of unique) (groups[c.category || "general"] ||= []).push(c);
    for (const k of Object.keys(groups)) groups[k].sort((a, b) => a.name.localeCompare(b.name));
    const cats = ORDER.filter((c) => groups[c]).concat(Object.keys(groups).filter((c) => !ORDER.includes(c)));

    const raw = (args[0] || "").toLowerCase();
    const want = ALIAS[raw] || raw;
    const { time, date } = theme.clock();
    const head = [
      theme.banner(),
      `👤 ${m.pushName || "friend"}  ·  🕒 ${time}, ${date}`,
      `🔰 Prefix *${p}*  ·  📦 ${unique.length} commands`,
      "",
    ];

    let messages;
    if (want === "all" || (want && groups[want])) {
      // detailed view: one or all categories, with descriptions
      const lines = [...head];
      for (const cat of want === "all" ? cats : [want]) {
        lines.push(`┏━ ${ICON[cat] || "📌"} *${cat.toUpperCase()}* (${groups[cat].length})`);
        for (const c of groups[cat]) lines.push(`┃ ➤ ${p}${c.name} ⟫ ${c.desc}`);
        lines.push(`┗${theme.RULE.slice(0, 10)}`, "");
      }
      messages = pages(lines);
    } else {
      // compact view: every category with its command names
      const lines = [...head];
      for (const cat of cats) {
        lines.push(`┏━ ${ICON[cat] || "📌"} *${cat.toUpperCase()}* (${groups[cat].length})`);
        lines.push(`┃ ${groups[cat].map((c) => c.name).join(" · ")}`);
        lines.push(`┗${theme.RULE.slice(0, 10)}`, "");
      }
      lines.push(`✧ *${p}menu <category>* shows details, e.g. *${p}menu group*`, `✧ *${p}menu all* lists everything with descriptions`);
      if (want) lines.unshift(`❓ No category called "${raw}". Showing the main menu.`, "");
      messages = pages(lines);
    }

    for (let i = 0; i < messages.length; i++) {
      const text = messages.length > 1 ? `${messages[i]}\n\n(${i + 1}/${messages.length})` : messages[i];
      const content = i === 0 && config.menuImage ? { image: { url: config.menuImage }, caption: text } : { text };
      try {
        await sock.sendMessage(jid, content, i === 0 ? { quoted: m } : undefined);
      } catch (e) {
        console.error(`[menu] sending page ${i + 1} failed: ${e.message}`);
        // retry once as plain text without the quote or image
        await sock.sendMessage(jid, { text });
      }
    }
  },
};
