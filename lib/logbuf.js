const util = require("util");
const alerts = require("./alerts");

let macTimes = [];

const lines = [];
let errorCount = 0;
const redact = (s) =>
  s
    .replace(/postgres(ql)?:\/\/[^@\s]+@/gi, "postgresql://***@")
    .replace(/Bearer\s+[A-Za-z0-9._-]+/g, "Bearer ***");

function push(level, args) {
  if (level === "error") errorCount++;
  // many Bad MAC errors = broken encryption sessions ("Waiting for this message" in chats)
  const first = typeof args[0] === "string" ? args[0] : "";
  if (/Bad MAC|MessageCounterError/.test(first)) {
    const now = Date.now();
    macTimes = macTimes.filter((t) => now - t < 10 * 60e3);
    macTimes.push(now);
    if (macTimes.length >= 25) {
      macTimes = [];
      alerts.alert("badmac", "Lots of decryption errors (Bad MAC). Chats may show 'Waiting for this message'. Send .repair from your number, or press Repair next to it on /admin.", 60 * 60e3);
    }
  }
  const text = redact(util.format(...args)).slice(0, 600);
  lines.push(`${new Date().toISOString().slice(11, 19)} ${level} ${text}`);
  if (lines.length > 300) lines.shift();
}

for (const level of ["log", "warn", "error"]) {
  const orig = console[level].bind(console);
  console[level] = (...args) => {
    try {
      push(level, args);
    } catch {}
    orig(...args);
  };
}

module.exports = {
  get: (n = 150) => lines.slice(-n),
  // errors since the last call (used by the daily report)
  takeErrorCount() {
    const n = errorCount;
    errorCount = 0;
    return n;
  },
};
