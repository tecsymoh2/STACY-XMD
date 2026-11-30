const { UserError } = require("./errors");
const { digits } = require("./utils");
const coins = require("./coins");

const ttt = new Map();
const hang = new Map();
const trivia = new Map();

const NUM = ["1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣", "6️⃣", "7️⃣", "8️⃣", "9️⃣"];
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const tag = (j) => `@${digits(j)}`;

// ---------- Tic-tac-toe ----------
function renderBoard(b) {
  const rows = [];
  for (let r = 0; r < 3; r++) {
    rows.push([0, 1, 2].map((c) => { const v = b[r * 3 + c]; return v === "X" ? "❌" : v === "O" ? "⭕" : NUM[r * 3 + c]; }).join(""));
  }
  return rows.join("\n");
}

function winner(b) {
  for (const [a, c, d] of LINES) if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a];
  return b.every(Boolean) ? "draw" : null;
}

function botMove(b) {
  const need = (mark) => {
    for (const L of LINES) {
      const vals = L.map((i) => b[i]);
      if (vals.filter((v) => v === mark).length === 2 && vals.filter((v) => v === null).length === 1) return L[vals.indexOf(null)];
    }
    return null;
  };
  let mv = need("O");
  if (mv === null) mv = need("X");
  if (mv === null && b[4] === null) mv = 4;
  if (mv === null) {
    const corners = [0, 2, 6, 8].filter((i) => b[i] === null);
    if (corners.length) mv = pick(corners);
  }
  if (mv === null) mv = pick(b.map((v, i) => (v ? null : i)).filter((i) => i !== null));
  return mv;
}

function startTtt(jid, player, opponent, session) {
  if (ttt.has(jid)) throw new UserError("A game is already running here. Use `tictactoe stop` to end it.");
  const game = { board: Array(9).fill(null), players: { X: player, O: opponent || "bot" }, turn: "X", session };
  ttt.set(jid, game);
  const vs = opponent ? `${tag(player)} ❌ vs ${tag(opponent)} ⭕` : `${tag(player)} ❌ vs the bot ⭕`;
  return { text: `🎮 *Tic-Tac-Toe*\n${vs}\n\n${renderBoard(game.board)}\n\n${tag(player)}, send a number 1-9 to play.`, mentions: [player, opponent].filter(Boolean) };
}

function stopTtt(jid) {
  return ttt.delete(jid);
}

function tttMove(jid, senderJid, n) {
  const g = ttt.get(jid);
  if (!g) return null;
  const current = g.players[g.turn];
  if (current === "bot" || digits(current) !== digits(senderJid)) return null;
  const idx = n - 1;
  if (g.board[idx]) return { text: "That square is taken. Pick another number.", mentions: [] };

  g.board[idx] = g.turn;
  let w = winner(g.board);
  if (!w) {
    g.turn = g.turn === "X" ? "O" : "X";
    if (g.players[g.turn] === "bot") {
      g.board[botMove(g.board)] = "O";
      w = winner(g.board);
      g.turn = "X";
    }
  }
  const board = renderBoard(g.board);
  if (w) {
    ttt.delete(jid);
    const winnerJid = w !== "draw" ? g.players[w] : null;
    const prize = winnerJid && winnerJid !== "bot" && g.session ? (coins.add(g.session, digits(winnerJid), 20), "\n+20 coins 🪙") : "";
    const text = (w === "draw" ? `${board}\n\n🤝 It's a draw!` : `${board}\n\n🏆 ${g.players[w] === "bot" ? "The bot wins!" : `${tag(g.players[w])} wins!`}`) + prize;
    return { text, mentions: g.players[w] && g.players[w] !== "bot" ? [g.players[w]] : [] };
  }
  const next = g.players[g.turn];
  return { text: `${board}\n\n${tag(next)}, your turn (${g.turn === "X" ? "❌" : "⭕"}).`, mentions: [next] };
}

// ---------- Hangman ----------
const WORDS = ["kenya", "nairobi", "mombasa", "safari", "elephant", "giraffe", "computer", "internet", "keyboard", "network", "database", "whatsapp", "football", "basketball", "chocolate", "umbrella", "mountain", "birthday", "treasure", "adventure", "library", "airplane", "rainbow", "festival", "teacher", "student", "village", "market", "morning", "friendship", "painting", "guitar", "journey", "kitchen", "weather", "science", "engineer", "farmer", "doctor", "holiday"];

function hangView(h) {
  const word = [...h.word].map((c) => (h.guessed.has(c) ? c : "_")).join(" ");
  return `${word}\n\n❤️ Lives: ${"❤️".repeat(6 - h.wrong)}${"🖤".repeat(h.wrong)}\nWrong: ${[...h.guessed].filter((c) => !h.word.includes(c)).join(" ") || "-"}`;
}

function hangStart(jid, session) {
  if (hang.has(jid)) throw new UserError("A hangman game is already running. Guess with `hangman <letter>`.");
  const h = { word: pick(WORDS), guessed: new Set(), wrong: 0, session };
  hang.set(jid, h);
  return `🪢 *Hangman*\nGuess the word with \`hangman <letter>\`\n\n${hangView(h)}`;
}

function hangGuess(jid, input, user) {
  const h = hang.get(jid);
  if (!h) return null;
  const g = input.toLowerCase().trim();
  if (!/^[a-z]+$/.test(g)) return "Send a letter or a word.";
  if (g.length > 1) {
    if (g === h.word) { hang.delete(jid); return `🎉 Correct! The word was *${h.word}*.${hangPrize(h, user)}`; }
    h.wrong++;
  } else {
    if (h.guessed.has(g)) return "You already tried that letter.";
    h.guessed.add(g);
    if (!h.word.includes(g)) h.wrong++;
  }
  if ([...h.word].every((c) => h.guessed.has(c))) { hang.delete(jid); return `🎉 You got it! The word was *${h.word}*.${hangPrize(h, user)}`; }
  if (h.wrong >= 6) { hang.delete(jid); return `💀 Game over. The word was *${h.word}*.`; }
  return hangView(h);
}

const hangStop = (jid) => hang.delete(jid);
const hangPrize = (h, user) => (h.session && user ? (coins.add(h.session, digits(user), 15), "\n+15 coins 🪙") : "");

// ---------- Trivia ----------
async function triviaStart(sock, m, jid, session) {
  if (trivia.has(jid)) throw new UserError("A trivia question is already open. Answer with A, B, C or D.");
  const res = await fetch("https://opentdb.com/api.php?amount=1&type=multiple&encode=url3986");
  const data = await res.json().catch(() => null);
  const q = data?.results?.[0];
  if (!q) throw new UserError("Couldn't get a question right now. Try again in a moment.");
  const dec = decodeURIComponent;
  const correct = dec(q.correct_answer);
  const options = [correct, ...q.incorrect_answers.map(dec)].sort(() => Math.random() - 0.5);
  const letters = ["a", "b", "c", "d"];
  const answer = letters[options.indexOf(correct)];

  const state = { answer, correct, session };
  state.timer = setTimeout(() => {
    if (trivia.get(jid) === state) {
      trivia.delete(jid);
      sock.sendMessage(jid, { text: `⏰ Time's up! The answer was *${answer.toUpperCase()}) ${correct}*` }).catch(() => {});
    }
  }, 30000);
  trivia.set(jid, state);

  const text = `🧠 *Trivia* (${dec(q.category)} · ${q.difficulty})\n\n${dec(q.question)}\n\n${options.map((o, i) => `${letters[i].toUpperCase()}) ${o}`).join("\n")}\n\nFirst correct letter wins. You have 30 seconds.`;
  await sock.sendMessage(jid, { text }, { quoted: m });
}

// Plain-text game input (moves and answers). Returns true if the message was consumed.
async function onText(sock, m, { jid, senderJid, text }) {
  const t = (text || "").trim();

  if (ttt.has(jid) && /^[1-9]$/.test(t)) {
    const r = tttMove(jid, senderJid, parseInt(t, 10));
    if (!r) return false;
    await sock.sendMessage(jid, { text: r.text, mentions: r.mentions }, { quoted: m });
    return true;
  }

  const tr = trivia.get(jid);
  if (tr && /^[a-d]$/i.test(t)) {
    if (t.toLowerCase() === tr.answer) {
      clearTimeout(tr.timer);
      trivia.delete(jid);
      if (tr.session) coins.add(tr.session, digits(senderJid), 30);
      await sock.sendMessage(jid, { text: `🎉 ${tag(senderJid)} got it! *${tr.answer.toUpperCase()}) ${tr.correct}*${tr.session ? "\n+30 coins 🪙" : ""}`, mentions: [senderJid] }, { quoted: m });
    }
    return true;
  }
  return false;
}

// ---------- Static content ----------
const TRUTHS = [
  "What's the most embarrassing thing you've done in public?", "What's a secret talent you have?", "Who was your first crush?",
  "What's the worst gift you've ever received?", "What's a lie you told that you still remember?", "What's your biggest fear?",
  "What's the last thing you searched on your phone?", "Which app do you spend the most time on?", "What's your most useless skill?",
  "What would you do with a million shillings in one day?", "Which friend do you text the most?", "What's the silliest thing you've cried about?",
  "What's your guilty-pleasure song?", "If you could swap lives with someone for a day, who?", "What's the strangest dream you remember?",
  "What's one habit you'd like to quit?", "What's the best advice you've ever received?", "What's something you pretend to like?",
];
const DARES = [
  "Send a voice note singing the chorus of your favorite song.", "Change your WhatsApp About to 'I love Mondays' for an hour.",
  "Send a selfie making your funniest face.", "Text the 5th contact in your list 'good morning' (it's evening).",
  "Talk in rhymes for the next 5 messages.", "Send your most recent emoji 10 times.", "Do 10 push-ups and send proof.",
  "Describe your day using only emojis.", "Send a voice note in your best robot voice.", "Say something nice about everyone in the group.",
  "Write a 2-line poem about the admin.", "Share the last photo in your gallery (if it's safe!).", "Speak only in questions for 5 minutes.",
  "Send a voice note laughing for 10 seconds.",
];
const BALL = [
  "It is certain.", "Without a doubt.", "Yes, definitely.", "You may rely on it.", "As I see it, yes.", "Most likely.", "Signs point to yes.",
  "Reply hazy, try again.", "Ask again later.", "Better not tell you now.", "Cannot predict now.", "Concentrate and ask again.",
  "Don't count on it.", "My reply is no.", "My sources say no.", "Outlook not so good.", "Very doubtful.",
];

module.exports = {
  onText, startTtt, stopTtt, tttMove, renderBoard, winner, botMove,
  hangStart, hangGuess, hangStop, triviaStart,
  truth: () => pick(TRUTHS), dare: () => pick(DARES), ball: () => pick(BALL),
};
