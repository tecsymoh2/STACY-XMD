// Who has received / read the messages sent from this account
const seen = new Map();
const MAX = 500;

function slot(id) {
  if (!seen.has(id)) {
    seen.set(id, { read: new Set(), delivered: new Set() });
    if (seen.size > MAX) seen.delete(seen.keys().next().value);
  }
  return seen.get(id);
}

module.exports = {
  record(updates) {
    for (const u of updates || []) {
      const who = u.receipt?.userJid;
      if (!u.key?.id || !who) continue;
      const s = slot(u.key.id);
      if (u.receipt.readTimestamp) s.read.add(who);
      else s.delivered.add(who);
    }
  },
  get(id) {
    const s = seen.get(id);
    return s ? { read: [...s.read], delivered: [...s.delivered] } : null;
  },
};
