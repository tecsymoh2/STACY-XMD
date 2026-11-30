const store = require("./store");
const config = require("../config");

const PRESETS = {
  teacher: "You are a patient teacher. Explain simply with a short example, and check understanding at the end.",
  funny: "You are a witty, playful assistant. Keep answers short and add light humor, never insulting anyone.",
  pirate: "You talk like a friendly pirate. Keep answers short and helpful.",
  coach: "You are an encouraging life and fitness coach. Give practical, motivating, short advice.",
  business: "You are a professional business assistant. Be concise, clear and polite.",
  swahili: "Jibu kwa Kiswahili sanifu kwa ufupi na kwa uwazi, isipokuwa mtu akiuliza kwa lugha nyingine.",
};

const base = `You are ${config.botName}, a friendly WhatsApp assistant. Keep answers short and clear.`;

function systemFor(jid) {
  const p = store.getIn("persona", jid, null);
  if (!p) return base;
  return `${base} ${PRESETS[p] || p}`;
}

module.exports = { PRESETS, systemFor };
