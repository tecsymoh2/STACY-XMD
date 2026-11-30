const store = require("./store");

// How long the bot was down before this start (measured from a heartbeat saved every 5 minutes)
const info = { downtimeMs: 0, count: 0 };

function init() {
  const hb = store.get("heartbeat", 0);
  info.downtimeMs = hb ? Math.max(0, Date.now() - hb) : 0;
  info.count = store.get("boots", 0) + 1;
  store.set("boots", info.count);
  store.set("heartbeat", Date.now());
}

function pretty(ms) {
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  return h < 48 ? `${h}h ${m % 60}m` : `${Math.floor(h / 24)} days`;
}

module.exports = { info, init, pretty };
