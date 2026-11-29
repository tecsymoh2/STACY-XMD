const store = require("./store");

function record(actor, action, detail = "") {
  const list = store.get("audit", []);
  list.push({ t: Date.now(), actor: String(actor).slice(0, 60), action, detail: String(detail).slice(0, 160) });
  while (list.length > 200) list.shift();
  store.set("audit", list);
}

module.exports = { record, recent: (n = 100) => store.get("audit", []).slice(-n).reverse() };
