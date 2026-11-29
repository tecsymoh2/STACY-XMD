const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const config = require("../config");
const sessions = require("./sessions");
const stats = require("./stats");
const mpesa = require("./mpesa");
const store = require("./store");
const logbuf = require("./logbuf");
const handler = require("./handler");

const pub = (f) => {
  try {
    return fs.readFileSync(path.join(__dirname, "..", "public", f));
  } catch {
    console.error(`[web] missing public/${f}`);
    return Buffer.from(`Page not available: upload the public/${f} file.`);
  }
};
const page = pub("index.html");
const adminPage = pub("admin.html");
const fails = new Map(); // ip -> { count, reset }

const clientIp = (req) =>
  (req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();

function blocked(ip) {
  const f = fails.get(ip);
  return !!f && f.reset > Date.now() && f.count >= 5;
}

function recordFail(ip) {
  const f = fails.get(ip);
  if (!f || f.reset <= Date.now()) fails.set(ip, { count: 1, reset: Date.now() + 10 * 60 * 1000 });
  else f.count++;
}

function passwordOk(input, expected) {
  if (!expected) return false;
  const a = crypto.createHash("sha256").update(String(input || "")).digest();
  const b = crypto.createHash("sha256").update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

function readJson(req, limit = 2000) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (c) => {
      data += c;
      if (data.length > limit) {
        reject(new Error("too large"));
        req.destroy();
      }
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(data || "{}"));
      } catch {
        reject(new Error("bad json"));
      }
    });
  });
}

function send(res, code, obj) {
  res.writeHead(code, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  res.end(JSON.stringify(obj));
}

// Extra admin dashboard actions (logs, command switches, global bans, notices, export)
async function adminExtra(url, body, res) {
  switch (url) {
    case "/api/admin/logs":
      send(res, 200, { lines: logbuf.get(200) });
      return true;

    case "/api/admin/commands": {
      const list = [...new Set(handler.commands.values())]
        .map((c) => ({ name: c.name, category: c.category || "general" }))
        .sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
      send(res, 200, { commands: list, disabled: store.get("disabledCmds", []), bans: store.get("globalbans", []) });
      return true;
    }

    case "/api/admin/toggle": {
      const name = String(body.command || "");
      if (![...handler.commands.keys()].includes(name)) {
        send(res, 404, { error: "Unknown command." });
        return true;
      }
      const set = new Set(store.get("disabledCmds", []));
      if (body.disabled) set.add(name);
      else set.delete(name);
      store.set("disabledCmds", [...set]);
      console.log(`[admin] command ${name} ${body.disabled ? "disabled" : "enabled"}`);
      send(res, 200, { ok: true });
      return true;
    }

    case "/api/admin/ban": {
      const n = String(body.number || "").replace(/\D/g, "");
      if (n.length < 8 || n.length > 15) {
        send(res, 400, { error: "Enter a number with country code, digits only." });
        return true;
      }
      const set = new Set(store.get("globalbans", []));
      if (body.on) set.add(n);
      else set.delete(n);
      store.set("globalbans", [...set]);
      console.log(`[admin] ${n} ${body.on ? "banned from" : "unbanned on"} the whole bot`);
      send(res, 200, { bans: [...set] });
      return true;
    }

    case "/api/admin/notice": {
      const text = String(body.text || "").trim().slice(0, 500);
      if (!text) {
        send(res, 400, { error: "Write a message first." });
        return true;
      }
      let sent = 0;
      for (const id of await sessions.listLinked()) {
        const sock = sessions.sock(id);
        if (!sock) continue;
        try {
          await sock.sendMessage(`${id}@s.whatsapp.net`, { text: `📢 *Notice from the ${config.botName} admin*\n\n${text}` });
          sent++;
        } catch (e) {
          console.error("[notice]", id, e.message);
        }
      }
      console.log(`[admin] notice sent to ${sent} number(s)`);
      send(res, 200, { sent });
      return true;
    }

    case "/api/admin/export":
      send(res, 200, { exportedAt: new Date().toISOString(), data: store.dump() });
      return true;
  }
  return false;
}

async function handle(req, res) {
  if (req.method === "GET" && (req.url === "/" || req.url.startsWith("/?"))) {
    res.writeHead(200, {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Frame-Options": "DENY",
    });
    return res.end(page);
  }
  if (req.method === "GET" && req.url === "/admin") {
    res.writeHead(200, {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Frame-Options": "DENY",
    });
    return res.end(adminPage);
  }
  if (req.method === "POST" && req.url.startsWith("/mpesa/callback/")) {
    const given = req.url.slice("/mpesa/callback/".length).split("?")[0];
    const expected = config.mpesa.callbackSecret;
    const ok =
      !!expected &&
      given.length === expected.length &&
      crypto.timingSafeEqual(Buffer.from(given), Buffer.from(expected));
    if (!ok) {
      res.writeHead(404);
      return res.end();
    }
    const body = await readJson(req, 30000).catch(() => null);
    if (body) mpesa.handleCallback(body, sessions.sock).catch((e) => console.error("[mpesa]", e.message));
    return send(res, 200, { ResultCode: 0, ResultDesc: "Accepted" });
  }
  if (req.method === "GET" && req.url === "/health") {
    res.writeHead(200, { "Content-Type": "text/plain" });
    return res.end(`${config.botName} is running`);
  }

  if (req.method === "POST" && req.url.startsWith("/api/")) {
    const isAdmin = req.url.startsWith("/api/admin/");
    const expected = isAdmin ? config.adminPassword : config.pairPassword;
    if (!expected) {
      return send(res, 503, {
        error: `Disabled. Set ${isAdmin ? "ADMIN_PASSWORD" : "PAIR_PASSWORD"} on the server.`,
      });
    }
    const ip = clientIp(req);
    if (blocked(ip)) return send(res, 429, { error: "Too many wrong attempts. Try again later." });

    const body = await readJson(req).catch(() => null);
    if (!body) return send(res, 400, { error: "Bad request." });
    if (!passwordOk(body.password, expected)) {
      recordFail(ip);
      return send(res, 401, { error: "Wrong password." });
    }

    if (req.url === "/api/admin/list") {
      const snap = stats.snapshot();
      const linked = await sessions.listLinked();
      return send(res, 200, {
        storage: config.databaseUrl ? "Neon Postgres" : "local files",
        started: snap.started,
        totals: snap.totals,
        top: snap.top,
        sessions: linked.map((n) => ({
          number: n,
          online: sessions.status(n) === "linked",
          messages: snap.per[n]?.messages || 0,
          commands: snap.per[n]?.commands || 0,
        })),
      });
    }

    if (isAdmin && (await adminExtra(req.url, body, res))) return;

    const number = String(body.number || "").replace(/\D/g, "");
    if (number.length < 8 || number.length > 15) {
      return send(res, 400, { error: "Enter your number with country code, digits only." });
    }

    if (req.url === "/api/admin/restart") {
      const ok = await sessions.restart(number);
      return send(res, ok ? 200 : 404, ok ? { ok: true } : { error: "Number is not linked." });
    }
    if (req.url === "/api/admin/unlink") {
      await sessions.unlink(number);
      return send(res, 200, { ok: true });
    }

    if (req.url === "/api/pair") {
      try {
        const mode = body.mode === "qr" ? "qr" : "code";
        return send(res, 200, await sessions.pair(number, mode));
      } catch (e) {
        if (e.message === "FULL") return send(res, 503, { error: "The bot is full right now." });
        console.error("[pair]", e.message);
        return send(res, 500, { error: `Could not get a code: ${String(e.message).slice(0, 120)}. Check the number (country code, digits only) and try again in a minute.` });
      }
    }
    if (req.url === "/api/status") return send(res, 200, await sessions.info(number));
    if (req.url === "/api/unlink") {
      await sessions.unlink(number);
      return send(res, 200, { status: "none" });
    }
  }

  res.writeHead(404, { "Content-Type": "text/plain" });
  res.end("Not found");
}

function start(port) {
  http
    .createServer((req, res) =>
      handle(req, res).catch((e) => {
        console.error("[web]", e);
        try {
          send(res, 500, { error: "Server error." });
        } catch {}
      })
    )
    .listen(port, () => console.log(`[STACY XMD] Web listening on ${port}`));
}

module.exports = { start };
