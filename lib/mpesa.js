const config = require("../config");
const store = require("./store");
const { UserError } = require("./errors");

const m = config.mpesa;
let token = { v: null, exp: 0 };
const hooks = new Map(); // purpose -> async (rec, outcome, getSock)

const callbackUrl = () =>
  m.callbackUrl ||
  (config.publicUrl && m.callbackSecret
    ? `${config.publicUrl.replace(/\/$/, "")}/mpesa/callback/${m.callbackSecret}`
    : "");

const enabled = () => !!(m.key && m.secret && m.shortcode && m.passkey && callbackUrl());
const base = () => (m.env === "sandbox" ? "https://sandbox.safaricom.co.ke" : "https://api.safaricom.co.ke");

function normalizePhone(p) {
  let d = String(p || "").replace(/\D/g, "");
  if (/^0[17]\d{8}$/.test(d)) d = "254" + d.slice(1);
  else if (/^[17]\d{8}$/.test(d)) d = "254" + d;
  return /^254[17]\d{8}$/.test(d) ? d : null;
}

async function getToken() {
  if (token.v && Date.now() < token.exp) return token.v;
  const auth = Buffer.from(`${m.key}:${m.secret}`).toString("base64");
  const res = await fetch(`${base()}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${auth}` },
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok || !j.access_token) {
    console.error("[mpesa] auth failed", res.status);
    throw new UserError("M-Pesa authentication failed. Check the consumer key and secret.");
  }
  token = { v: j.access_token, exp: Date.now() + 50 * 60 * 1000 };
  return token.v;
}

// Nairobi time (UTC+3) as YYYYMMDDHHmmss
const timestamp = () => new Date(Date.now() + 3 * 3600e3).toISOString().replace(/\D/g, "").slice(0, 14);
const password = (ts) => Buffer.from(m.shortcode + m.passkey + ts).toString("base64");

function prunePayments() {
  const all = Object.entries(store.section("payments"));
  if (all.length <= 300) return;
  all.sort((a, b) => a[1].at - b[1].at);
  for (const [id] of all.slice(0, all.length - 300)) store.setIn("payments", id, undefined);
}

async function stkPush({ phone, amount, reference, session = null, jid = null, by = null, purpose = "pay", meta = {} }) {
  const ts = timestamp();
  const body = {
    BusinessShortCode: m.shortcode,
    Password: password(ts),
    Timestamp: ts,
    TransactionType: m.type,
    Amount: amount,
    PartyA: phone,
    PartyB: m.partyB || m.shortcode,
    PhoneNumber: phone,
    CallBackURL: callbackUrl(),
    AccountReference: String(reference || "Payment").slice(0, 12),
    TransactionDesc: "Payment",
  };
  const res = await fetch(`${base()}/mpesa/stkpush/v1/processrequest`, {
    method: "POST",
    headers: { Authorization: `Bearer ${await getToken()}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok || String(j.ResponseCode) !== "0") {
    console.error("[mpesa] stk failed", res.status, j.errorMessage || j.ResponseDescription);
    throw new UserError(`M-Pesa rejected the request: ${j.errorMessage || j.ResponseDescription || res.status}`);
  }
  store.setIn("payments", j.CheckoutRequestID, {
    session, jid, by, phone, amount, ref: body.AccountReference, purpose, meta, status: "pending", at: Date.now(),
  });
  prunePayments();
  return j.CheckoutRequestID;
}

// Ask Safaricom what happened to a push whose callback never arrived
async function queryStatus(checkoutId) {
  const ts = timestamp();
  const res = await fetch(`${base()}/mpesa/stkpushquery/v1/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${await getToken()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ BusinessShortCode: m.shortcode, Password: password(ts), Timestamp: ts, CheckoutRequestID: checkoutId }),
  });
  const j = await res.json().catch(() => ({}));
  if (j.ResultCode !== undefined) return { done: true, code: Number(j.ResultCode), desc: j.ResultDesc };
  return { done: false }; // still processing
}

function onResult(purpose, fn) {
  hooks.set(purpose, fn);
}

async function finalize(id, rec, outcome, getSock) {
  if (!rec || rec.status !== "pending") return;
  rec.status = outcome.paid ? "paid" : "failed";
  if (outcome.paid) rec.paidAt = Date.now();
  rec.receipt = outcome.receipt || rec.receipt || "";
  rec.paidAmount = outcome.amount ?? rec.amount;
  rec.reason = outcome.reason || "";
  store.setIn("payments", id, rec);

  const hook = hooks.get(rec.purpose);
  if (hook) {
    await hook(rec, outcome, getSock).catch((e) => console.error("[mpesa hook]", e.message));
    return;
  }
  const sock = rec.session && getSock(rec.session);
  if (!sock || !rec.jid) return;
  const text = outcome.paid
    ? `✅ Payment received\nAmount: KES ${rec.paidAmount}\nReceipt: ${rec.receipt || "(see M-Pesa SMS)"}\nPhone: ${rec.phone}\nRef: ${rec.ref}`
    : `❌ Payment not completed (${rec.phone}, KES ${rec.amount})\nReason: ${rec.reason}`;
  await sock.sendMessage(rec.jid, { text });
}

async function handleCallback(body, getSock) {
  const cb = body?.Body?.stkCallback;
  if (!cb) return;
  const rec = store.getIn("payments", cb.CheckoutRequestID, null);
  const items = cb.CallbackMetadata?.Item || [];
  const pick = (n) => items.find((i) => i.Name === n)?.Value;
  await finalize(
    cb.CheckoutRequestID,
    rec,
    { paid: cb.ResultCode === 0, receipt: pick("MpesaReceiptNumber"), amount: pick("Amount"), reason: cb.ResultDesc },
    getSock
  );
}

// Check pending payments that never got a callback (runs every minute)
async function reconcile(getSock, { force = false } = {}) {
  if (!enabled()) return 0;
  const now = Date.now();
  let queried = 0;
  for (const [id, rec] of Object.entries(store.section("payments"))) {
    if (rec.status !== "pending") continue;
    const age = now - rec.at;
    if (age > 45 * 60e3) {
      await finalize(id, rec, { paid: false, reason: "No response from M-Pesa (expired)" }, getSock);
      continue;
    }
    if (!force && (age < 90e3 || now - (rec.lastQuery || 0) < 60e3)) continue;
    if (queried >= 3) break;
    queried++;
    rec.lastQuery = now;
    store.setIn("payments", id, rec);
    try {
      const r = await queryStatus(id);
      if (r.done) await finalize(id, rec, { paid: r.code === 0, reason: r.desc }, getSock);
    } catch (e) {
      console.error("[mpesa] status check failed:", e.message);
    }
  }
  return queried;
}

module.exports = { enabled, normalizePhone, stkPush, queryStatus, handleCallback, reconcile, onResult };
