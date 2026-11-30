const store = require("./store");
const config = require("../config");
const mpesa = require("./mpesa");
const { digits } = require("./utils");
const { UserError } = require("./errors");

const carts = new Map();
const TTL = 30 * 60e3;

const shopOf = (s) => store.getIn("shop", s, { on: false, items: [] });
const money = (n) => `KES ${Number(n).toLocaleString("en-US")}`;
const isDm = (jid) => !jid.endsWith("@g.us") && !jid.includes("broadcast") && !jid.endsWith("@newsletter");

function menuText(sh) {
  const lines = sh.items.map((it, i) => `${i + 1}. ${it.name} - ${money(it.price)}`);
  return `🛍️ *Menu*\n\n${lines.join("\n")}\n\nReply with item numbers, e.g. *1* or *2x3* (item 2, quantity 3). Then send *PAY*. Send *CANCEL* to clear.`;
}

const total = (cart) => cart.lines.reduce((n, l) => n + l.price * l.qty, 0);
const cartText = (cart) =>
  `🧺 *Your order*\n${cart.lines.map((l) => `• ${l.name} x${l.qty} = ${money(l.price * l.qty)}`).join("\n")}\n\n*Total: ${money(total(cart))}*\n\nSend more items, *PAY* to checkout, or *CANCEL*.`;

function parseItems(text, items) {
  const out = [];
  for (const m of text.matchAll(/(\d+)\s*(?:x|×|\*)\s*(\d+)|(\d+)/gi)) {
    const idx = parseInt(m[1] || m[3], 10) - 1;
    const qty = Math.min(parseInt(m[2] || "1", 10), 20);
    if (items[idx] && qty > 0) out.push({ item: items[idx], qty });
  }
  return out;
}

function createOrder(session, jid, cart, status) {
  const id = store.get("orderSeq", 0) + 1;
  store.set("orderSeq", id);
  const order = {
    id, session, jid, customer: digits(jid), items: cart.lines.map((l) => ({ ...l })),
    total: total(cart), status, at: Date.now(),
  };
  store.setIn("orders", String(id), order);
  return order;
}

const orderLines = (o) => o.items.map((l) => `• ${l.name} x${l.qty}`).join("\n");

// Plain-text shopping flow in private chats. Returns true if the message was handled.
async function handle(sock, m, { sessionId, jid, text }) {
  if (m.key.fromMe || !isDm(jid)) return false;
  const sh = shopOf(sessionId);
  if (!sh.on || !sh.items.length) return false;
  const t = (text || "").trim();
  if (!t || t.startsWith(config.prefix)) return false;

  const low = t.toLowerCase();
  const key = `${sessionId}|${jid}`;
  let cart = carts.get(key);
  if (cart && cart.exp < Date.now()) cart = null;
  const say = async (x) => {
    await sock.sendMessage(jid, { text: x }, { quoted: m });
    return true;
  };

  if (["menu", "order", "shop"].includes(low)) {
    carts.set(key, { lines: [], state: "browse", exp: Date.now() + TTL });
    return say(menuText(sh));
  }
  if (!cart) return false;
  cart.exp = Date.now() + TTL;

  if (low === "cancel") {
    carts.delete(key);
    return say("Order cancelled. Send *menu* to start again.");
  }

  const canPay = mpesa.enabled() && sessionId === config.ownerNumber;

  if (cart.state === "phone") {
    const phone = mpesa.normalizePhone(low === "same" ? digits(jid) : t);
    if (!phone) return say("That doesn't look like a Safaricom number. Send it like 07XXXXXXXX, or *SAME* to use this WhatsApp number.");
    const order = createOrder(sessionId, jid, cart, "awaiting_payment");
    try {
      const checkoutId = await mpesa.stkPush({
        phone, amount: order.total, reference: `ORDER${order.id}`, session: sessionId, jid, by: jid,
        purpose: "order", meta: { orderId: order.id },
      });
      order.checkoutId = checkoutId;
      store.setIn("orders", String(order.id), order);
      cart.state = "waiting";
      return say(`📲 Check your phone for the M-Pesa prompt for ${money(order.total)} (order #${order.id}). I'll confirm here when it's paid.`);
    } catch (e) {
      order.status = "failed";
      store.setIn("orders", String(order.id), order);
      cart.state = "browse";
      return say(e instanceof UserError ? "I couldn't start the payment. Please try again in a moment." : "Something went wrong. Please try again.");
    }
  }

  if (["pay", "checkout", "done"].includes(low)) {
    if (!cart.lines.length) return say("Your cart is empty. Send item numbers first, e.g. *1* or *2x3*.");
    if (canPay) {
      cart.state = "phone";
      return say(`Total ${money(total(cart))}. Send the M-Pesa number to pay with (07XXXXXXXX), or *SAME* to use this WhatsApp number.`);
    }
    const order = createOrder(sessionId, jid, cart, "placed");
    carts.delete(key);
    await sock.sendMessage(`${sessionId}@s.whatsapp.net`, {
      text: `🛍️ New order #${order.id} from @${order.customer}\n${orderLines(order)}\nTotal: ${money(order.total)}\n(not paid yet)`,
      mentions: [jid],
    }).catch(() => {});
    return say(`✅ Order #${order.id} placed (${money(order.total)}). The seller will contact you.`);
  }

  if (cart.state === "waiting") return say("I'm waiting for your M-Pesa payment. Send *CANCEL* to start over.");

  const picks = parseItems(t, sh.items);
  if (!picks.length) return false;
  for (const { item, qty } of picks) {
    const line = cart.lines.find((l) => l.name === item.name);
    if (line) line.qty += qty;
    else cart.lines.push({ name: item.name, price: item.price, qty });
  }
  return say(cartText(cart));
}

// Called by M-Pesa when an order payment finishes
async function onPayment(rec, outcome, getSock) {
  const order = store.getIn("orders", String(rec.meta?.orderId), null);
  if (!order) return;
  order.status = outcome.paid ? "paid" : "failed";
  order.receipt = outcome.receipt || "";
  if (outcome.paid) order.paidAt = Date.now();
  store.setIn("orders", String(order.id), order);
  carts.delete(`${order.session}|${order.jid}`);

  const sock = getSock(order.session);
  if (!sock) return;
  if (outcome.paid) {
    await sock.sendMessage(order.jid, {
      text: `✅ Payment received. Thank you!\nOrder #${order.id}\n${orderLines(order)}\nPaid: ${money(rec.paidAmount ?? order.total)}${order.receipt ? `\nReceipt: ${order.receipt}` : ""}`,
    }).catch(() => {});
    await sock.sendMessage(`${order.session}@s.whatsapp.net`, {
      text: `💰 Order #${order.id} PAID by @${order.customer}\n${orderLines(order)}\n${money(order.total)}${order.receipt ? ` · ${order.receipt}` : ""}\n\nMark done with .orderdone ${order.id}`,
      mentions: [order.jid],
    }).catch(() => {});
  } else {
    await sock.sendMessage(order.jid, {
      text: `❌ The payment for order #${order.id} wasn't completed (${outcome.reason || "cancelled"}). Send *menu* to try again.`,
    }).catch(() => {});
  }
}

module.exports = { handle, onPayment, shopOf, menuText, parseItems };
