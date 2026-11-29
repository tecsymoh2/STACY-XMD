const config = require("../config");
const store = require("./store");
const { UserError } = require("./errors");

const m = config.mpesa;
let token = { v: null, exp: 0 };

const callbackUrl = () =>
  m.callbackUrl ||
  (config.publicUrl && m.callbackSecret
    ? `${config.publicUrl.replace(/\/$/, "")}/mpesa/callback/${m.callbackSecret}`
    : "");

const enabled = () => !!(m.key && m.secret && m.shortcode && m.passkey && callbackUrl());
const base = () =>
  m.env === "sandbox" ? "https://sandbox.safaricom.co.ke" : "https://api.safaricom.co.ke";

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
const timestamp = () =>
  new Date(Date.now() + 3 * 3600e3).toISOString().replace(/\D/g, "").slice(0, 14);

function prunePayments() {
  const all = Object.entries(store.section("payments"));
  if (all.length <= 100) return;
  all.sort((a, b) => a[1].at - b[1].at);
  for (const [id] of all.slice(0, all.length - 100)) store.setIn("payments", id, undefined);
}

async function stkPush({ phone, amount, reference, session, jid, by }) {
  const ts = timestamp();
  const body = {
    BusinessShortCode: m.shortcode,
    Password: Buffer.from(m.shortcode + m.passkey + ts).toString("base64"),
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
    session, jid, by, phone, amount, ref: body.AccountReference, status: "pending", at: Date.now(),
  });
  prunePayments();
  return j.CheckoutRequestID;
}

async function handleCallback(body, getSock) {
  const cb = body?.Body?.stkCallback;
  if (!cb) return;
  const rec = store.getIn("payments", cb.CheckoutRequestID, null);
  if (!rec || rec.status !== "pending") return;

  const items = cb.CallbackMetadata?.Item || [];
  const pick = (n) => items.find((i) => i.Name === n)?.Value;
  let text;
  if (cb.ResultCode === 0) {
    rec.status = "paid";
    rec.receipt = pick("MpesaReceiptNumber");
    rec.paidAmount = pick("Amount");
    text = `✅ Payment received\nAmount: KES ${rec.paidAmount ?? rec.amount}\nReceipt: ${rec.receipt}\nPhone: ${rec.phone}\nRef: ${rec.ref}`;
  } else {
    rec.status = "failed";
    rec.reason = cb.ResultDesc;
    text = `❌ Payment not completed (${rec.phone}, KES ${rec.amount})\nReason: ${cb.ResultDesc}`;
  }
  store.setIn("payments", cb.CheckoutRequestID, rec);

  const sock = getSock(rec.session);
  if (sock) await sock.sendMessage(rec.jid, { text });
}

module.exports = { enabled, normalizePhone, stkPush, handleCallback };
