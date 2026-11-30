const store = require("./store");
const { askAI, useQuota, limitMessage } = require("./ai");
const { getGroupContext } = require("./utils");
const { addWarn } = require("./moderation");
const games = require("./games");
const persona = require("./persona");

const LINK_RE = /chat\.whatsapp\.com\/[A-Za-z0-9]{10,}/i;
const history = new Map();
const lastAi = new Map();
const noticed = new Set();
const spamLog = new Map();

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const hasBadWord = (text, words) =>
  words.some((w) => new RegExp(`(^|[^a-z0-9])${esc(w)}([^a-z0-9]|$)`, "i").test(text));

function isSpam(jid, senderJid) {
  const key = `${jid}|${senderJid}`;
  const now = Date.now();
  const arr = (spamLog.get(key) || []).filter((t) => now - t < 8000);
  arr.push(now);
  spamLog.set(key, arr);
  if (arr.length >= 6) {
    spamLog.delete(key);
    return true;
  }
  return false;
}

async function runPassive(sock, m, { jid, isGroup, senderJid, isOwner, text, sessionId }) {
  if (text && (await games.onText(sock, m, { jid, senderJid, text }))) return;
  if (m.key.fromMe || !text) return;

  // Group protection: anti-link, bad words, anti-spam
  if (isGroup) {
    const words = store.getIn("badwords", jid, []);
    const wantLink = store.has("antilink", jid);
    const wantSpam = store.has("antispam", jid);
    if (wantLink || wantSpam || words.length) {
      try {
        const g = await getGroupContext(sock, jid, senderJid);
        if (!g.isAdmin && !isOwner) {
          let reason = null;
          if (wantLink && LINK_RE.test(text)) reason = "group invite links are not allowed";
          else if (words.length && hasBadWord(text, words)) reason = "bad language";
          else if (wantSpam && isSpam(jid, senderJid)) reason = "spamming";
          if (reason) {
            if (g.isBotAdmin) await sock.sendMessage(jid, { delete: m.key }).catch(() => {});
            await addWarn(sock, jid, senderJid, reason, g);
            return;
          }
        }
      } catch (e) {
        console.error("[guard]", e.message);
      }
    }
  }

  // AI chat mode
  if (store.has("chatbot", jid)) {
    const now = Date.now();
    if (now - (lastAi.get(jid) || 0) < 2000) return;
    lastAi.set(jid, now);

    if (!useQuota(sessionId).ok) {
      const day = new Date().toDateString();
      if (!noticed.has(`${sessionId}|${jid}|${day}`)) {
        noticed.add(`${sessionId}|${jid}|${day}`);
        await sock.sendMessage(jid, { text: limitMessage() }, { quoted: m });
      }
      return;
    }

    const past = history.get(jid) || [];
    past.push({ role: "user", content: text });
    try {
      const reply = await askAI(past.slice(-10), { system: persona.systemFor(jid) });
      past.push({ role: "assistant", content: reply });
      history.set(jid, past.slice(-10));
      await sock.sendMessage(jid, { text: reply }, { quoted: m });
    } catch (e) {
      console.error("[chatbot]", e.message);
    }
  }
}

function clearHistory(jid) {
  history.delete(jid);
}

module.exports = { runPassive, clearHistory };
