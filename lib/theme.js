const config = require("../config");
const version = require("./version");

function uptime() {
  const s = Math.floor(process.uptime());
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  return d ? `${d}d ${h}h ${m}m` : `${h}h ${m}m ${s % 60}s`;
}

const RULE = "━━━━━━━━━━━━━━━━━━━━━";

// The signature header used by .menu, .alive and the startup message
function banner() {
  return [
    `┏${RULE}`,
    `┃  *${config.botName.toUpperCase()} BOT*`,
    `┃  *VERSION ${version}*`,
    `┃  *UPTIME ${uptime()}*`,
    `┗${RULE}`,
  ].join("\n");
}

const row = (k, v) => `▎ ${k} ⟫ ${v}`;

function clock() {
  const now = new Date();
  return {
    time: now.toLocaleTimeString("en-GB", { timeZone: config.timezone, hour: "2-digit", minute: "2-digit" }),
    date: now.toLocaleDateString("en-GB", { timeZone: config.timezone, weekday: "short", day: "numeric", month: "short" }),
  };
}

module.exports = { uptime, banner, row, clock, RULE, version };
