require("dotenv").config();
const env = (k, d = "") => process.env[k] || d;

module.exports = {
  botName: "STACY XMD",
  prefix: env("PREFIX", "."),
  ownerNumber: env("OWNER_NUMBER").replace(/\D/g, ""),
  pairingNumber: env("PAIRING_NUMBER").replace(/\D/g, ""),
  timezone: env("TIMEZONE", "Africa/Nairobi"),
  menuImage: env("MENU_IMAGE"),
  menuLink: env("MENU_LINK"),
  startupMessage: env("STARTUP_MESSAGE", "on") !== "off", // message to yourself when paired / back online

  // AI (Groq)
  groqKey: env("GROQ_API_KEY"),
  groqModel: "llama-3.3-70b-versatile",
  groqVisionModel: env("GROQ_VISION_MODEL", "meta-llama/llama-4-scout-17b-16e-instruct"),
  groqSttModel: env("GROQ_STT_MODEL", "whisper-large-v3-turbo"),
  aiDailyLimit: parseInt(env("AI_DAILY_LIMIT", "30"), 10),

  // Safety
  encryptionKey: env("ENCRYPTION_KEY"),
  rateUser: parseInt(env("RATE_USER", "8"), 10), // commands per 10 seconds per person
  rateSession: parseInt(env("RATE_SESSION", "120"), 10), // commands per minute per linked number
  healthTime: env("HEALTH_REPORT_TIME", "08:00"),
  totalsTime: env("TOTALS_REPORT_TIME", "20:00"),
  birthdayTime: env("BIRTHDAY_TIME", "08:00"),

  // Paid access to the pairing page (pay by M-Pesa to link a number)
  paidAccess: env("PAID_ACCESS") === "on",
  planPrice: parseInt(env("PLAN_PRICE_KES", "100"), 10),
  planDays: parseInt(env("PLAN_DAYS", "30"), 10),

  // Storage
  dataDir: env("DATA_DIR", __dirname),
  databaseUrl: env("DATABASE_URL"),
  authPrefix: env("AUTH_PREFIX", "stacy"),

  // Website
  pairPassword: env("PAIR_PASSWORD"),
  // Pairing page without a password: PAIR_OPEN=on, or no PAIR_PASSWORD set (unless paid access is on). PAIR_OPEN=off forces the password.
  pairOpen: env("PAIR_OPEN") !== "off" && (env("PAIR_OPEN") === "on" || (!env("PAIR_PASSWORD") && env("PAID_ACCESS") !== "on")),
  maxPending: parseInt(env("MAX_PENDING_PAIRS", "5"), 10), // people allowed to be pairing at the same moment
  adminPassword: env("ADMIN_PASSWORD"),
  maxSessions: parseInt(env("MAX_SESSIONS", "20"), 10),
  publicUrl: env("PUBLIC_URL"),

  // M-Pesa Daraja (STK Push)
  mpesa: {
    env: env("MPESA_ENV", "production"), // production | sandbox
    key: env("MPESA_CONSUMER_KEY"),
    secret: env("MPESA_CONSUMER_SECRET"),
    shortcode: env("MPESA_SHORTCODE"),
    passkey: env("MPESA_PASSKEY"),
    type: env("MPESA_TRANSACTION_TYPE", "CustomerPayBillOnline"), // or CustomerBuyGoodsOnline
    partyB: env("MPESA_PARTYB"), // till number for buy goods; defaults to shortcode
    callbackUrl: env("MPESA_CALLBACK_URL"), // full URL override
    callbackSecret: env("MPESA_CALLBACK_SECRET"), // used in /mpesa/callback/<secret>
  },
};
