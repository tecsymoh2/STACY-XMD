const { UserError } = require("../lib/errors");

module.exports = {
  name: "github",
  aliases: ["gh"],
  category: "tools",
  desc: "Look up a GitHub user: github torvalds",
  async run({ text, reply, config }) {
    const user = text.trim().split(/\s+/)[0];
    if (!/^[A-Za-z0-9-]{1,39}$/.test(user || "")) return reply(`Usage: ${config.prefix}github <username>`);
    const res = await fetch(`https://api.github.com/users/${user}`, { headers: { "User-Agent": "STACY-XMD-bot" } });
    if (res.status === 404) throw new UserError("No such GitHub user.");
    const u = await res.json();
    reply(
      `🐙 *${u.name || u.login}* (@${u.login})\n${u.bio ? u.bio + "\n" : ""}\n📦 Repos: ${u.public_repos}\n👥 Followers: ${u.followers} · Following: ${u.following}\n🔗 ${u.html_url}`
    );
  },
};
