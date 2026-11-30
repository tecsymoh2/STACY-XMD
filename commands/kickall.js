module.exports = {
  name: "kickall",
  category: "group",
  desc: "Remove every non-admin member (owner only): kickall confirm",
  groupOnly: true,
  botAdmin: true,
  ownerOnly: true,
  async run({ sock, jid, args, group, reply, config }) {
    const targets = group.participants.filter((p) => !p.admin).map((p) => p.id);
    if ((args[0] || "").toLowerCase() !== "confirm") {
      return reply(`⚠️ This removes ${targets.length} non-admin members from this group.\nType ${config.prefix}kickall confirm to continue.`);
    }
    await reply(`Removing ${targets.length} members...`);
    let done = 0;
    for (let i = 0; i < targets.length; i += 5) {
      const batch = targets.slice(i, i + 5);
      try {
        await sock.groupParticipantsUpdate(jid, batch, "remove");
        done += batch.length;
      } catch (e) {
        console.error("[kickall]", e.message);
      }
      await new Promise((r) => setTimeout(r, 2000));
    }
    reply(`Done. Removed ${done} of ${targets.length}.`);
  },
};
