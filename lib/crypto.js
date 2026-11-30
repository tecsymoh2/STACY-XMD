const crypto = require("crypto");
const config = require("../config");

// AES-256-GCM. Stored value looks like { enc: 1, iv, tag, data } (all base64).
const key = config.encryptionKey
  ? crypto.createHash("sha256").update(config.encryptionKey).digest()
  : null;

const enabled = () => !!key;

function encrypt(text) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", key, iv);
  const data = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return { enc: 1, iv: iv.toString("base64"), tag: c.getAuthTag().toString("base64"), data: data.toString("base64") };
}

function decrypt(obj) {
  if (!key) throw new Error("data is encrypted but ENCRYPTION_KEY is not set");
  try {
    const d = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(obj.iv, "base64"));
    d.setAuthTag(Buffer.from(obj.tag, "base64"));
    return Buffer.concat([d.update(Buffer.from(obj.data, "base64")), d.final()]).toString("utf8");
  } catch {
    throw new Error("cannot decrypt stored data: wrong ENCRYPTION_KEY?");
  }
}

// text (JSON string) -> JSON string to store
const wrap = (text) => (key ? JSON.stringify(encrypt(text)) : text);

// stored value (already parsed) -> the plain stored value
const unwrap = (stored) => (stored && stored.enc === 1 ? JSON.parse(decrypt(stored)) : stored);

module.exports = { enabled, wrap, unwrap };
