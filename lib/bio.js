const config = require("../config");

module.exports = function renderBio(template) {
  const now = new Date();
  const s = Math.floor(process.uptime());
  return template
    .replace(/\{time\}/g, now.toLocaleTimeString("en-GB", { timeZone: config.timezone, hour: "2-digit", minute: "2-digit" }))
    .replace(/\{date\}/g, now.toLocaleDateString("en-GB", { timeZone: config.timezone, day: "numeric", month: "short" }))
    .replace(/\{uptime\}/g, `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`)
    .slice(0, 139);
};
