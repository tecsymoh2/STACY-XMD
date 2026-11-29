const store = require("./store");

const cache = new Map(); // groupJid -> { userDigits: count }
const dirty = new Set();

function load(jid) {
  if (!cache.has(jid)) cache.set(jid, { ...store.getIn("activity", jid, {}) });
  return cache.get(jid);
}

function add(jid, userDigits) {
  const g = load(jid);
  g[userDigits] = (g[userDigits] || 0) + 1;
  dirty.add(jid);
}

function flush() {
  for (const jid of dirty) {
    const g = cache.get(jid);
    const top = Object.entries(g).sort((a, b) => b[1] - a[1]).slice(0, 200);
    store.setIn("activity", jid, Object.fromEntries(top));
  }
  dirty.clear();
}

setInterval(flush, 2 * 60 * 1000).unref();

module.exports = {
  add,
  flush,
  top(jid, n = 10) {
    return Object.entries(load(jid)).sort((a, b) => b[1] - a[1]).slice(0, n);
  },
  total(jid) {
    return Object.values(load(jid)).reduce((a, b) => a + b, 0);
  },
};
