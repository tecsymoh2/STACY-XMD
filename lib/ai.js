const config = require("../config");
const store = require("./store");
const { UserError } = require("./errors");

const BASE = "https://api.groq.com/openai/v1";
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: config.timezone });
const headers = () => ({ Authorization: `Bearer ${config.groqKey}` });

// The main owner is unlimited; every other linked number gets a daily quota
function useQuota(sessionId) {
  if (config.ownerNumber && sessionId === config.ownerNumber) return { ok: true };
  const day = today();
  const rec = store.getIn("aiusage", sessionId, null);
  const count = rec && rec.day === day ? rec.count : 0;
  if (count >= config.aiDailyLimit) return { ok: false };
  store.setIn("aiusage", sessionId, { day, count: count + 1 });
  return { ok: true };
}

const limitMessage = () =>
  `Daily AI limit reached (${config.aiDailyLimit} requests). It resets tomorrow.`;

async function chat(body) {
  if (!config.groqKey) throw new UserError("AI is not configured. Set GROQ_API_KEY.");
  const res = await fetch(`${BASE}/chat/completions`, {
    method: "POST",
    headers: { ...headers(), "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error("[ai]", res.status, data.error?.message);
    throw new UserError("The AI service is busy or unavailable. Try again in a moment.");
  }
  return data.choices?.[0]?.message?.content || "No response from AI.";
}

const SYSTEM = `You are ${config.botName}, a friendly WhatsApp assistant. Keep answers short and clear.`;

function askAI(messages, { system = SYSTEM } = {}) {
  return chat({
    model: config.groqModel,
    messages: [{ role: "system", content: system }, ...messages],
  });
}

function askVision(jpeg, question) {
  return chat({
    model: config.groqVisionModel,
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: question || "Describe this image briefly." },
          { type: "image_url", image_url: { url: `data:image/jpeg;base64,${jpeg.toString("base64")}` } },
        ],
      },
    ],
  });
}

async function transcribe(buffer) {
  if (!config.groqKey) throw new UserError("AI is not configured. Set GROQ_API_KEY.");
  const form = new FormData();
  form.append("file", new Blob([buffer]), "voice.ogg");
  form.append("model", config.groqSttModel);
  const res = await fetch(`${BASE}/audio/transcriptions`, {
    method: "POST",
    headers: headers(),
    body: form,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error("[stt]", res.status, data.error?.message);
    throw new UserError("Could not transcribe that audio.");
  }
  return data.text || "";
}

module.exports = { askAI, askVision, transcribe, useQuota, limitMessage };
