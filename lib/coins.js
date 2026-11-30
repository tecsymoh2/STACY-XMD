const store = require("./store");

const get = (session, user) => store.getIn("coins", session, {})[user] || 0;

function add(session, user, n) {
  const all = { ...store.getIn("coins", session, {}) };
  all[user] = Math.max(0, (all[user] || 0) + n);
  store.setIn("coins", session, all);
  return all[user];
}

const top = (session, n = 10) =>
  Object.entries(store.getIn("coins", session, {})).sort((a, b) => b[1] - a[1]).slice(0, n);

module.exports = { get, add, top };
