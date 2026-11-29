// Recent messages kept in memory so Baileys can retry failed sends and decrypt poll votes
const msgs = new Map();
const MAX = 2000;
const k = (key) => `${key.remoteJid}|${key.id}`;

module.exports = {
  add(m) {
    if (!m?.key?.id || !m.message) return;
    msgs.set(k(m.key), m.message);
    if (msgs.size > MAX) msgs.delete(msgs.keys().next().value);
  },
  get(key) {
    return key?.id ? msgs.get(k(key)) : undefined;
  },
};
