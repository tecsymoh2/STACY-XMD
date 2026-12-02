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
const access = require("./access");
const audit = require("./audit");
const rl = require("./ratelimit");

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
  if (!f || f.reset <= Date.now()) {
    fails.set(ip, { count: 1, reset: Date.now() + 10 * 60 * 1000 });
    return 1;
  }
  return ++f.count;
}

const unlinkCodes = new Map(); // number -> { code, exp, tries }
const planOn = () => config.paidAccess && mpesa.enabled();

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
  const action = url.split("/").pop();
  if (["toggle", "ban", "notice", "grant", "revoke"].includes(action)) {
    audit.record("admin", action, JSON.stringify({ ...body, password: undefined, text: body.text ? "(message)" : undefined }));
  }
  switch (url) {
    case "/api/admin/audit":
      send(res, 200, { items: audit.recent(100) });
      return true;

    case "/api/admin/access":
      send(res, 200, { items: access.list(), enabled: planOn(), price: config.planPrice, days: config.planDays });
      return true;

    case "/api/admin/grant": {
      const n = String(body.number || "").replace(/\D/g, "");
      const days = Math.min(Math.max(parseInt(body.days, 10) || 0, 1), 3650);
      if (n.length < 8 || n.length > 15) {
        send(res, 400, { error: "Enter a number with country code, digits only." });
        return true;
      }
      const until = access.grant(n, days, { source: "admin" });
      send(res, 200, { until });
      return true;
    }

    case "/api/admin/revoke": {
      access.revoke(String(body.number || "").replace(/\D/g, ""));
      send(res, 200, { ok: true });
      return true;
    }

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

  if (req.method === "GET" && req.url === "/api/plan") {
    return send(res, 200, { enabled: planOn(), price: config.planPrice, days: config.planDays });
  }

  if (req.method === "POST" && req.url.startsWith("/api/")) {
    const isAdmin = req.url.startsWith("/api/admin/");
    const ip = clientIp(req);
    const body = await readJson(req).catch(() => null);
    if (!body) return send(res, 400, { error: "Bad request." });

    const number = String(body.number || "").replace(/\D/g, "");
    const numberOk = number.length >= 8 && number.length <= 15;

    // ---- public paid-access routes (no password) ----
    if (req.url === "/api/access" || req.url === "/api/buy") {
      if (!planOn()) return send(res, 503, { error: "Paid access isn't available." });
      if (!numberOk) return send(res, 400, { error: "Enter your WhatsApp number with country code, digits only." });
      if (req.url === "/api/access") {
        return send(res, 200, { active: access.has(number), until: access.info(number)?.until || null });
      }
      const phone = mpesa.normalizePhone(body.phone);
      if (!phone) return send(res, 400, { error: "Enter a Safaricom number like 07XXXXXXXX to pay with." });
      if (!rl.hit(`buy|ip|${ip}`, 10, 3600e3) || !rl.hit(`buy|ph|${phone}`, 3, 3600e3)) {
        return send(res, 429, { error: "Too many payment attempts. Try again later." });
      }
      if (!rl.hit(`buy|cool|${phone}`, 1, 60e3)) {
        return send(res, 429, { error: "Please wait a minute before trying again." });
      }
      try {
        await mpesa.stkPush({
          phone, amount: config.planPrice, reference: "STACY", purpose: "access",
          meta: { waNumber: number, days: config.planDays },
        });
        audit.record("web", "payment requested", `${number} via ${phone.slice(0, 6)}***`);
        return send(res, 200, { ok: true });
      } catch (e) {
        console.error("[buy]", e.message);
        return send(res, 502, { error: "Could not start the M-Pesa payment. Try again shortly." });
      }
    }

    const expected = isAdmin ? config.adminPassword : config.pairPassword;
    if (!expected && !(config.paidAccess && !isAdmin)) {
      return send(res, 503, { error: `Disabled. Set ${isAdmin ? "ADMIN_PASSWORD" : "PAIR_PASSWORD"} on the server.` });
    }
    if (blocked(ip)) return send(res, 429, { error: "Too many wrong attempts. Try again later." });

    const okPass = passwordOk(body.password, expected);
    const okAccess = !isAdmin && config.paidAccess && numberOk && access.has(number);
    if (!okPass && !okAccess) {
      if (recordFail(ip) === 1) audit.record(ip, "failed login", req.url);
      return send(res, 401, { error: isAdmin ? "Wrong password." : "Wrong password, or this number has no active access." });
    }

    if (req.url === "/api/admin/list") {
      const snap = stats.snapshot();
      const linked = await sessions.listLinked();
      return send(res, 200, {
        storage: config.databaseUrl ? "Neon Postgres" : "local files",
        encrypted: require("./crypto").enabled() && !!config.databaseUrl,
        started: snap.started,
        totals: snap.totals,
        top: snap.top,
        sessions: linked.map((n) => ({
          number: n,
          online: sessions.status(n) === "linked",
          state: sessions.state(n),
          messages: snap.per[n]?.messages || 0,
          commands: snap.per[n]?.commands || 0,
        })),
      });
    }

    if (isAdmin && (await adminExtra(req.url, body, res))) return;

    if (!numberOk) {
      return send(res, 400, { error: "Enter your number with country code, digits only." });
    }

    if (req.url === "/api/admin/restart") {
      const ok = await sessions.restart(number);
      audit.record("admin", "restart", number);
      return send(res, ok ? 200 : 404, ok ? { ok: true } : { error: "Number is not linked." });
    }
    if (req.url === "/api/admin/repair") {
      try {
        const n = await sessions.repair(number);
        audit.record("admin", "repair", number);
        return send(res, 200, { removed: n });
      } catch (e) {
        return send(res, 404, { error: e.message });
      }
    }
    if (req.url === "/api/admin/unlink") {
      await sessions.unlink(number);
      audit.record("admin", "unlink", number);
      return send(res, 200, { ok: true });
    }

    if (req.url === "/api/pair") {
      try {
        const mode = body.mode === "qr" ? "qr" : "code";
        audit.record(okAccess && !okPass ? "paid user" : "pairing page", "pair requested", `${number} (${mode})`);
        return send(res, 200, await sessions.pair(number, mode));
      } catch (e) {
        if (e.message === "FULL") return send(res, 503, { error: "The bot is full right now." });
        console.error("[pair]", e.message);
        return send(res, 500, { error: `Could not get a code: ${String(e.message).slice(0, 120)}. Check the number (country code, digits only) and try again in a minute.` });
      }
    }
    if (req.url === "/api/status") return send(res, 200, await sessions.info(number));

    if (req.url === "/api/unlink") {
      const linked = (await sessions.listLinked()).includes(number);
      if (!linked) {
        // nothing saved yet: this just cancels an unfinished pairing
        await sessions.unlink(number);
        return send(res, 200, { status: "none" });
      }
      // two-step: a code is sent to that WhatsApp account first
      const code = String(body.code || "").trim();
      if (!code) {
        const sock = sessions.sock(number);
        if (!sock) {
          return send(res, 409, { error: "That number is offline, so I can't send you a confirmation code. Ask the admin to unlink it." });
        }
        const c = String(crypto.randomInt(100000, 1000000));
        unlinkCodes.set(number, { code: c, exp: Date.now() + 5 * 60e3, tries: 0 });
        await sock.sendMessage(`${number}@s.whatsapp.net`, {
          text: `🔐 Your unlink code is *${c}*. It expires in 5 minutes. If you didn't ask for this, ignore it.`,
        }).catch(() => {});
        return send(res, 200, { codeSent: true });
      }
      const pending = unlinkCodes.get(number);
      if (!pending || pending.exp < Date.now()) return send(res, 400, { error: "That code expired. Start again." });
      if (++pending.tries > 5) {
        unlinkCodes.delete(number);
        return send(res, 429, { error: "Too many wrong codes. Start again." });
      }
      if (code !== pending.code) return send(res, 400, { error: "Wrong code." });
      unlinkCodes.delete(number);
      await sessions.unlink(number);
      audit.record("pairing page", "unlink", number);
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
