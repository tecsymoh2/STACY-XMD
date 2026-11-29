const { spawn } = require("child_process");
const { UserError } = require("./errors");

function chunks(text, max = 190) {
  const parts = [];
  let cur = "";
  for (const w of text.split(/\s+/)) {
    if ((cur + " " + w).trim().length > max) {
      if (cur) parts.push(cur);
      cur = w.slice(0, max);
    } else {
      cur = (cur + " " + w).trim();
    }
  }
  if (cur) parts.push(cur);
  return parts;
}

// Uses Google Translate's unofficial text-to-speech endpoint (no key, may change or rate-limit)
async function gtts(text, lang) {
  const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(lang)}&q=${encodeURIComponent(text)}`;
  const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
  if (!res.ok) throw new UserError("Voice service is unavailable right now.");
  return Buffer.from(await res.arrayBuffer());
}

function toOpus(mp3) {
  return new Promise((resolve, reject) => {
    const ff = spawn("ffmpeg", [
      "-loglevel", "error", "-i", "pipe:0",
      "-c:a", "libopus", "-b:a", "32k", "-ar", "48000", "-f", "ogg", "pipe:1",
    ]);
    const out = [];
    ff.stdout.on("data", (d) => out.push(d));
    ff.on("error", () => reject(new UserError("ffmpeg is not installed on the server.")));
    ff.on("close", (c) =>
      c === 0 ? resolve(Buffer.concat(out)) : reject(new UserError("Could not make the voice note."))
    );
    ff.stdin.on("error", () => {});
    ff.stdin.end(mp3);
  });
}

async function speak(text, lang = "en") {
  const bufs = [];
  for (const part of chunks(text)) bufs.push(await gtts(part, lang));
  return toOpus(Buffer.concat(bufs));
}

module.exports = { speak, chunks };
