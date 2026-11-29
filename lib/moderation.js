const store = require("./store");
const { digits } = require("./utils");

async function addWarn(sock, jid, userJid, reason, group) {
  const key = `${jid}|${digits(userJid)}`;
  const max = store.getIn("warnlimit", jid, 3);
  const count = store.getIn("warns", key, 0) + 1;
  const tag = `@${digits(userJid)}`;

  if (count >= max && group?.isBotAdmin) {
    store.setIn("warns", key, undefined);
    try {
      await sock.groupParticipantsUpdate(jid, [userJid], "remove");
    } catch {}
    await sock.sendMessage(jid, {
      text: `${tag} was removed after ${max} warnings (${reason}).`,
      mentions: [userJid],
    });
    return { kicked: true, count };
  }

  store.setIn("warns", key, count);
  await sock.sendMessage(jid, {
    text: `⚠️ ${tag} warning ${count}/${max}: ${reason}`,
    mentions: [userJid],
  });
  return { kicked: false, count };
}

module.exports = { addWarn };
