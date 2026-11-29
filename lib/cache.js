// Minimal TTL cache with the interface Baileys expects (get/set/del/flushAll)
class SimpleCache {
  constructor(ttlMs = 5 * 60 * 1000, max = 5000) {
    this.ttl = ttlMs;
    this.max = max;
    this.map = new Map();
  }
  get(key) {
    const e = this.map.get(key);
    if (!e) return undefined;
    if (e.exp < Date.now()) {
      this.map.delete(key);
      return undefined;
    }
    return e.value;
  }
  set(key, value) {
    if (this.map.size >= this.max) this.map.delete(this.map.keys().next().value);
    this.map.set(key, { value, exp: Date.now() + this.ttl });
  }
  del(key) {
    this.map.delete(key);
  }
  flushAll() {
    this.map.clear();
  }
}
module.exports = SimpleCache;
