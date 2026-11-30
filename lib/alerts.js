const config = require("../config");

let getSock = null;
const last = new Map();

// Tell the main owner on WhatsApp (throttled per key)
async function alert(key, text, cooldownMs = 10 * 60 * 1000) {
  console.error(`[alert] ${text}`);
  if (Date.now() - (last.get(key) || 0) < cooldownMs) return;
  last.set(key, Date.now());
  const owner = config.ownerNumber;
  const sock = owner && getSock && getSock(owner);
  if (!sock) return;
  await sock.sendMessage(`${owner}@s.whatsapp.net`, { text: `🚨 ${text}` }).catch(() => {});
}

module.exports = { alert, init: (fn) => { getSock = fn; } };
