// People this number has talked to (used as the audience for status posts)
const store = require("./store");
const MAX = 500;

module.exports = {
  track(sessionId, jid) {
    if (!jid || !jid.endsWith("@s.whatsapp.net")) return;
    const list = store.getIn("contacts", sessionId, []);
    if (list.includes(jid)) return;
    list.push(jid);
    if (list.length > MAX) list.shift();
    store.setIn("contacts", sessionId, list);
  },
  list(sessionId) {
    return store.getIn("contacts", sessionId, []);
  },
};
