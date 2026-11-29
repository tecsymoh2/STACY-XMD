const buckets = new Map();

// true = allowed, false = over the limit
function hit(key, limit, windowMs) {
  const now = Date.now();
  const arr = (buckets.get(key) || []).filter((t) => now - t < windowMs);
  if (arr.length >= limit) {
    buckets.set(key, arr);
    return false;
  }
  arr.push(now);
  buckets.set(key, arr);
  if (buckets.size > 20000) buckets.delete(buckets.keys().next().value);
  return true;
}

module.exports = { hit };
