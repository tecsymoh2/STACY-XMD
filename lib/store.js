const fs = require("fs");
const path = require("path");
const config = require("../config");
const alerts = require("./alerts");

const FILE = path.join(config.dataDir, "data", "settings.json");
fs.mkdirSync(path.dirname(FILE), { recursive: true });

let data = {};
let remote = null;
let timer = null;
let dirty = false;
try {
  data = JSON.parse(fs.readFileSync(FILE, "utf8"));
} catch {}

async function flush() {
  clearTimeout(timer);
  timer = null;
  if (!dirty) return;
  dirty = false;
  try {
    if (remote) await remote.save(data);
    else fs.writeFileSync(FILE, JSON.stringify(data, null, 2));
  } catch (e) {
    dirty = true;
    console.error("[store] save failed:", e.message);
    alerts.alert("store", `Saving settings failed: ${e.message}`);
  }
}

function save() {
  dirty = true;
  if (!timer) timer = setTimeout(flush, 800);
}

module.exports = {
  flush,
  dump() {
    return JSON.parse(JSON.stringify(data));
  },
  async init(r) {
    remote = r;
    const saved = await r.load();
    if (saved) data = saved;
  },
  get(key, def) {
    return data[key] === undefined ? def : data[key];
  },
  set(key, value) {
    data[key] = value;
    save();
  },
  // section/id helpers: data[section][id]
  getIn(section, id, def) {
    const s = data[section];
    return s && s[id] !== undefined ? s[id] : def;
  },
  setIn(section, id, value) {
    data[section] = data[section] || {};
    if (value === undefined) delete data[section][id];
    else data[section][id] = value;
    save();
  },
  section(name) {
    return data[name] || {};
  },
  has(section, id) {
    return !!(data[section] && data[section][id]);
  },
  toggle(section, id, on) {
    this.setIn(section, id, on ? true : undefined);
  },
};
