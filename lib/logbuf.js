const util = require("util");

const lines = [];
const redact = (s) =>
  s
    .replace(/postgres(ql)?:\/\/[^@\s]+@/gi, "postgresql://***@")
    .replace(/Bearer\s+[A-Za-z0-9._-]+/g, "Bearer ***");

function push(level, args) {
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

module.exports = { get: (n = 150) => lines.slice(-n) };
