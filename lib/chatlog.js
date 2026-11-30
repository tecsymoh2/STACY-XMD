// Recent group messages kept in memory only, for groups where .summarize is switched on
const store = require("./store");

const logs = new Map();

module.exports = {
  record(jid, name, text) {
    if (!store.has("summarize", jid)) return;
    const arr = logs.get(jid) || [];
    arr.push({ name, text: text.slice(0, 300) });
    if (arr.length > 300) arr.shift();
    logs.set(jid, arr);
  },
  get: (jid, n) => (logs.get(jid) || []).slice(-n),
  clear: (jid) => logs.delete(jid),
};
