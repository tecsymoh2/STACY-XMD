const { UserError } = require("../lib/errors");

const parse = (s) => {
  const code = (s.match(/whatsapp\.com\/channel\/([A-Za-z0-9_-]+)/) || [])[1];
  if (code) return { type: "invite", key: code };
  if (/@newsletter$/.test(s)) return { type: "jid", key: s };
  return null;
};

module.exports = {
  name: "channel",
  aliases: ["newsletter"],
  category: "channels",
  desc: "WhatsApp channels: channel info|follow|unfollow|create|post|react|mute|unmute|name|desc|delete",
  ownerOnly: true,
  async run({ sock, args, reply, config }) {
    const sub = (args[0] || "").toLowerCase();
    const p = config.prefix;
    try {
      if (sub === "info" || sub === "follow" || sub === "unfollow") {
        const ref = parse(args[1] || "");
        if (!ref) return reply(`Usage: ${p}channel ${sub} <channel link or id@newsletter>`);
        const meta = await sock.newsletterMetadata(ref.type, ref.key);
        if (sub === "follow") await sock.newsletterFollow(meta.id);
        if (sub === "unfollow") await sock.newsletterUnfollow(meta.id);
        const subs = meta.subscribers ?? meta.thread_metadata?.subscribers_count ?? "?";
        const name = meta.name ?? meta.thread_metadata?.name?.text ?? "channel";
        return reply(
          sub === "info" ? `*${name}*\nID: ${meta.id}\nFollowers: ${subs}` : `${sub === "follow" ? "Following" : "Unfollowed"} ${name}.`
        );
      }
      if (sub === "create") {
        const [name, ...desc] = args.slice(1).join(" ").split("|").map((s) => s.trim());
        if (!name) return reply(`Usage: ${p}channel create Name | Description`);
        const c = await sock.newsletterCreate(name, desc.join(" ") || undefined);
        return reply(`Channel created.\nID: ${c.id}`);
      }
      if (sub === "post") {
        const jid = args[1];
        const body = args.slice(2).join(" ");
        if (!/@newsletter$/.test(jid || "") || !body) return reply(`Usage: ${p}channel post <id@newsletter> <text>`);
        await sock.sendMessage(jid, { text: body });
        return reply("Posted.");
      }
      if (sub === "react") {
        const [, jid, serverId, emoji] = args;
        if (!/@newsletter$/.test(jid || "") || !serverId || !emoji) return reply(`Usage: ${p}channel react <id@newsletter> <post number> <emoji>`);
        await sock.newsletterReactMessage(jid, serverId, emoji);
        return reply("Reacted.");
      }
      if (["mute", "unmute", "name", "desc", "delete"].includes(sub)) {
        const jid = args[1];
        const body = args.slice(2).join(" ");
        if (!/@newsletter$/.test(jid || "")) return reply(`Usage: ${p}channel ${sub} <id@newsletter>${sub === "name" || sub === "desc" ? " <text>" : ""}`);
        if (sub === "mute") await sock.newsletterMute(jid);
        if (sub === "unmute") await sock.newsletterUnmute(jid);
        if (sub === "name") {
          if (!body) return reply(`Usage: ${p}channel name <id@newsletter> <new name>`);
          await sock.newsletterUpdateName(jid, body);
        }
        if (sub === "desc") {
          if (!body) return reply(`Usage: ${p}channel desc <id@newsletter> <new description>`);
          await sock.newsletterUpdateDescription(jid, body);
        }
        if (sub === "delete") {
          if (body !== "confirm") return reply("This deletes the channel permanently. Add the word *confirm* at the end to continue.");
          await sock.newsletterDelete(jid);
        }
        return reply("Done.");
      }
    } catch (e) {
      console.error("[channel]", e.message);
      throw new UserError("That channel action failed. Check the link or ID, and that you own the channel for posting.");
    }
    reply(`Use:\n${p}channel info <link>\n${p}channel follow|unfollow <link>\n${p}channel create Name | Description\n${p}channel post <id@newsletter> <text>\n${p}channel react <id@newsletter> <post no.> <emoji>\n${p}channel mute|unmute|delete <id@newsletter>\n${p}channel name|desc <id@newsletter> <text>`);
  },
};
