const { getAggregateVotesInPollMessage } = require("@whiskeysockets/baileys");

const updates = new Map(); // pollId -> accumulated vote updates
const lastByChat = new Map();

const creationOf = (msg) =>
  msg?.pollCreationMessage || msg?.pollCreationMessageV2 || msg?.pollCreationMessageV3;

module.exports = {
  register(jid, id) {
    lastByChat.set(jid, id);
    updates.set(id, []);
    if (updates.size > 200) updates.delete(updates.keys().next().value);
  },
  last(jid) {
    return lastByChat.get(jid);
  },
  tracked(id) {
    return updates.has(id);
  },
  addUpdates(id, list) {
    if (!updates.has(id)) return;
    updates.get(id).push(...list);
  },
  summary(id, creation, meId) {
    const poll = creationOf(creation);
    if (!poll || !updates.has(id)) return null;
    const agg = getAggregateVotesInPollMessage({ message: creation, pollUpdates: updates.get(id) }, meId);
    const total = agg.reduce((n, o) => n + o.voters.length, 0);
    const lines = agg.map((o) => {
      const bar = total ? "█".repeat(Math.round((10 * o.voters.length) / total)) : "";
      return `${o.name}: ${o.voters.length} ${bar}`;
    });
    return `📊 *${poll.name}*\n\n${lines.join("\n")}\n\nTotal votes: ${total}`;
  },
};
