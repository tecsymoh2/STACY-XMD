const store = require("../lib/store");
const { getGroupContext } = require("../lib/utils");

function summary(ev) {
  const by = (v) => Object.entries(ev.rsvps).filter(([, x]) => x === v).map(([u]) => u);
  const yes = by("yes"), maybe = by("maybe"), no = by("no");
  const list = (a) => (a.length ? a.map((u) => `@${u}`).join(" ") : "-");
  return {
    text: `📅 *${ev.title}*\n🕒 ${ev.when}\n\n✅ Going (${yes.length}): ${list(yes)}\n🤔 Maybe (${maybe.length}): ${list(maybe)}\n❌ Not going (${no.length}): ${list(no)}\n\nReply with *.rsvp yes*, *.rsvp maybe* or *.rsvp no*`,
    mentions: [...yes, ...maybe, ...no].map((u) => `${u}@s.whatsapp.net`),
  };
}

module.exports = {
  name: "event",
  category: "community",
  desc: "Group event with RSVPs: event Title | when | event | event close (admins create)",
  groupOnly: true,
  async run({ sock, m, jid, args, text, senderJid, isOwner, reply, config }) {
    const ev = store.getIn("events", jid, null);
    const a = (args[0] || "").toLowerCase();

    if (!text) {
      if (!ev) return reply(`No event yet. An admin can create one: ${config.prefix}event Birthday party | Saturday 4pm`);
      const s = summary(ev);
      return sock.sendMessage(jid, s, { quoted: m });
    }
    const g = await getGroupContext(sock, jid, senderJid);
    if (!g.isAdmin && !isOwner) return reply("Only group admins can create or close events.");

    if (a === "close" || a === "cancel") {
      store.setIn("events", jid, undefined);
      return reply("Event closed.");
    }
    const [title, when] = text.split("|").map((s) => s.trim());
    if (!title || !when) return reply(`Usage: ${config.prefix}event Title | when (e.g. Saturday 4pm at the park)`);
    const created = { title: title.slice(0, 100), when: when.slice(0, 100), rsvps: {} };
    store.setIn("events", jid, created);
    await sock.sendMessage(jid, summary(created), { quoted: m });
  },
};
