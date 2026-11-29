const sharp = require("sharp");

const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[c]));
const FONT = "DejaVu Sans, Arial, Helvetica, sans-serif";

const STYLES = {
  neon: (t, W, H) => `
    <defs><filter id="g" x="-30%" y="-50%" width="160%" height="200%"><feGaussianBlur stdDeviation="9"/></filter></defs>
    <rect width="100%" height="100%" fill="#0a0a14"/>
    <text x="50%" y="58%" text-anchor="middle" font-family="${FONT}" font-weight="bold" font-size="120" fill="#00f0ff" filter="url(#g)">${t}</text>
    <text x="50%" y="58%" text-anchor="middle" font-family="${FONT}" font-weight="bold" font-size="120" fill="#ffffff" stroke="#00f0ff" stroke-width="3">${t}</text>`,
  fire: (t) => `
    <defs><linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff176"/><stop offset="0.5" stop-color="#ff9800"/><stop offset="1" stop-color="#d32f2f"/></linearGradient>
    <filter id="g" x="-30%" y="-50%" width="160%" height="200%"><feGaussianBlur stdDeviation="10"/></filter></defs>
    <rect width="100%" height="100%" fill="#120400"/>
    <text x="50%" y="58%" text-anchor="middle" font-family="${FONT}" font-weight="bold" font-size="120" fill="#ff5722" filter="url(#g)">${t}</text>
    <text x="50%" y="58%" text-anchor="middle" font-family="${FONT}" font-weight="bold" font-size="120" fill="url(#f)">${t}</text>`,
  gold: (t) => `
    <defs><linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset="0.5" stop-color="#e0a800"/><stop offset="1" stop-color="#8a6100"/></linearGradient></defs>
    <rect width="100%" height="100%" fill="#14100a"/>
    <text x="50%" y="58%" text-anchor="middle" font-family="${FONT}" font-weight="bold" font-size="120" fill="url(#f)" stroke="#5c4200" stroke-width="2">${t}</text>`,
  glitch: (t) => `
    <rect width="100%" height="100%" fill="#000000"/>
    <text x="50%" y="58%" dx="-6" text-anchor="middle" font-family="${FONT}" font-weight="bold" font-size="120" fill="#ff0040">${t}</text>
    <text x="50%" y="58%" dx="6" text-anchor="middle" font-family="${FONT}" font-weight="bold" font-size="120" fill="#00e5ff">${t}</text>
    <text x="50%" y="58%" text-anchor="middle" font-family="${FONT}" font-weight="bold" font-size="120" fill="#ffffff">${t}</text>`,
  matrix: (t) => `
    <defs><filter id="g" x="-30%" y="-50%" width="160%" height="200%"><feGaussianBlur stdDeviation="6"/></filter></defs>
    <rect width="100%" height="100%" fill="#000a00"/>
    <text x="50%" y="58%" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-weight="bold" font-size="110" fill="#00ff41" filter="url(#g)">${t}</text>
    <text x="50%" y="58%" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-weight="bold" font-size="110" fill="#7dff9b">${t}</text>`,
  ice: (t) => `
    <defs><linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#4fc3f7"/></linearGradient></defs>
    <rect width="100%" height="100%" fill="#06223a"/>
    <text x="50%" y="58%" text-anchor="middle" font-family="${FONT}" font-weight="bold" font-size="120" fill="url(#f)" stroke="#0288d1" stroke-width="2">${t}</text>`,
};

async function render(text, style) {
  const fn = STYLES[style];
  if (!fn) throw new Error("unknown style");
  const t = esc(text);
  const W = Math.min(1600, Math.max(700, text.length * 85 + 140));
  const H = 320;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${fn(t, W, H)}</svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

module.exports = { render, styles: Object.keys(STYLES), STYLES, esc };
