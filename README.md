# STACY XMD

A multi-number WhatsApp bot built on the official `@whiskeysockets/baileys`, with its own pairing website and admin page.
Requires Node 20+ (and ffmpeg for stickers and voice notes; the Dockerfile installs it).

## Run
1. `cp .env.example .env` and set at least `PAIR_PASSWORD`
2. `npm install`
3. `npm start`
4. Open `http://localhost:3000`, enter your number and the password, and link it with a pairing code or a QR code.

Each linked number is its own owner: owner commands work from its own WhatsApp account, and its settings are separate.

## Websites
- `/` pairing page (needs `PAIR_PASSWORD`): code or QR, unlink button, wrong passwords are rate limited.
- `/admin` dashboard (needs `ADMIN_PASSWORD`): linked numbers, online status, message/command counts, restart and unlink.
- `/health` plain status for uptime pingers.

## Commands
- General: menu, ping, alive, owner
- AI: ai, vision, ocr, tts, voice, transcribe, summarize, persona, chatbot
- Media: sticker, toimg, take, textmaker, emojimix, viewonce, videonote
- Games: tictactoe, hangman, trivia, truth, dare, 8ball, ship
- Community: daily, balance, give, richest, event, rsvp, birthday, chama
- Tools: remind, schedule, reminders, unremind, poll, pollresult, seen, chat, location, contact, status, del, edit, pinmsg, react, translate, ss, github, rate, qr, age, countdown, prayer, note, todo, weather, calc
- Fun: joke, fact, quote, flip, dice
- Profile: pp, about, onwa, profile, block, privacy, defaultephemeral
- Group: tagall, hidetag, staff, topmembers, kick, kickall, add, promote, demote, groupinfo, link, revoke, mute (timed), unmute, silence, unsilence, lock, unlock, antilink, antispam, badword, warn, warns, resetwarn, warnlimit, welcome, goodbye, rules, disable, enable, disabled, setname, setdesc, setpp, requests, ephemeral, addmode, approvalmode, join, groupcheck, leave, creategroup, community
- Channels: channel (info, follow, unfollow, create, post, react, mute, unmute, name, desc, delete)
- Business: shop, orders, orderdone, catalog, collections, bizinfo
- Auto: alwaysonline, autotype, autorecord, autoread, autostatus, autobio, away, typing, presence, anticall, antidelete, startmsg, repair, pmpermit, approve, disapprove
- Finance: pay, payments, paystatus
- Owner: mode, broadcast, ban, unban, banlist

## Admin dashboard (`/admin`, needs `ADMIN_PASSWORD`)
Linked numbers with online status and counts, restart and unlink, a notice to every linked number, switches to turn any command off for everyone except the main owner, a bot-wide number ban list, recent logs (database URLs are hidden), and a JSON export of settings.

## Startup message and menu
- When a number is paired, and each time the bot comes back after a restart, that account gets a card in its own chat: `*STACY XMD BOT*`, `*VERSION x*`, `*UPTIME x*`, plus number, time, prefix, command count, mode, storage, how long it was offline, restart number, and which automatic features are on. `.startmsg on|off|test` controls it, `STARTUP_MESSAGE=off` disables it everywhere, and restart messages are limited to one per 3 minutes.
- `.menu` is a compact one-message overview. `.menu <category>` (for example `.menu group`, `.menu games`) shows details and `.menu all` lists everything in pages of about 3,000 characters. If WhatsApp refuses the quoted reply, the menu is re-sent as plain text and the reason is logged as `[menu] sending page ... failed`.

## Safety and monitoring
- **Encrypted logins:** set `ENCRYPTION_KEY` and saved logins and settings in the database are stored encrypted (AES-256-GCM). Older records are encrypted at startup. Keep a copy of the key: without it nothing can be read.
- **Alerts:** the main owner (`OWNER_NUMBER`) gets a WhatsApp message when a number is logged out, keeps disconnecting, or saving to the database fails.
- **Reports:** a daily health report (default 08:00) and a payments total (default 20:00), both sent to the main owner.
- **Rate limits:** `RATE_USER` commands per 10 seconds per person and `RATE_SESSION` per minute per number, plus per-command cooldowns on heavy commands.
- **Per-group switches:** group admins can turn commands off for members with `disable <command>`.
- **Audit trail:** links, unlinks, bans, command switches, notices and failed logins are listed on `/admin`.
- **Two-step unlink:** unlinking from the pairing page sends a code to that WhatsApp number first.

## Paid access
Set `PAID_ACCESS=on`, the `MPESA_*` variables, `PUBLIC_URL` and `MPESA_CALLBACK_SECRET`. The pairing page then offers an M-Pesa STK push for `PLAN_PRICE_KES` / `PLAN_DAYS`. After payment the number can pair without the password. A warning is sent 3 days before access ends and the number is unlinked when it ends. Grant or revoke access by hand on `/admin`. The main owner never expires. Payments with no callback are checked with Safaricom's status query every minute (and with `.paystatus`).

## Order bot
`.shop add Chapati | 30` builds a menu, `.shop on` turns it on. Customers message *menu*, send item numbers (like `1` or `2x3`), then *PAY*. On the main owner account they get an M-Pesa prompt and a receipt; on other accounts the order is sent to the seller unpaid. You are notified of each order; `.orders` and `.orderdone <id>` manage them.

## CypherX platform
`cx-platform.json` in the project root holds the code the CypherX hosting platform looks for when you deploy this repo there. Keep it at the root of the repository. The bot itself does not read it. On that platform set the same environment variables as on any host (see `.env.example`), for example `DATABASE_URL` and `PAIR_PASSWORD`.

## Notes
- AI: every number except `OWNER_NUMBER` gets `AI_DAILY_LIMIT` requests per day (shared across ai, vision, voice, transcribe, chatbot).
- Voice notes use Google Translate's unofficial text-to-speech endpoint, which can change or rate-limit.
- Reminders and schedules are stored with the settings and survive restarts. Times use `TIMEZONE`.
- Anti-delete keeps received messages in memory for up to 2 hours and sends deleted ones only to the account's own chat.
- M-Pesa: set the `MPESA_*` variables, `PUBLIC_URL` and `MPESA_CALLBACK_SECRET`. `.pay` works only from the `OWNER_NUMBER` account. Safaricom posts results to `/mpesa/callback/<secret>`.
- Counts on the admin page reset when the bot restarts.
- Text effects (`textmaker`) are drawn locally with sharp and need fonts, which the Dockerfile installs (`fonts-dejavu-core`).
- `ss` uses the free thum.io screenshot service and `translate` uses an unofficial Google endpoint; both can change.
- `pmpermit` warns and then blocks unknown numbers who message you first. Don't enable it on a number customers use.
- `kickall` removes every non-admin member and works only for the main account owner after `kickall confirm`.
- Baileys is unofficial; WhatsApp can ban numbers. Use spare numbers and avoid spam or bulk messaging.

## "Waiting for this message" (broken encryption sessions)
If the bot's replies show *Waiting for this message* on your phone, or the logs show `Bad MAC` or `Key used already or never filled`, the end-to-end encryption sessions between the phone and the bot are out of sync. This usually follows two copies using one login at the same time. Fix: send `.repair` from your own number (or press **Repair** next to the number on `/admin`). The bot forgets those sessions (not the login), reconnects, and sends a `REPAIRED` card. Old messages that already show "Waiting" stay as they are. A burst of Bad MAC errors also sends the main owner a WhatsApp alert.

## One copy per number (conflicts)
WhatsApp allows one live connection per login. If two copies of the bot use the same login, WhatsApp kicks one off with `440 conflict`, and both then keep reconnecting and kicking each other. This version prevents that:
- With a database, each number has a lock row. A second copy waits (`another copy of the bot is using this number`) until the first stops, and takes over after at most ~45 seconds. On shutdown the lock is released at once, so deploys hand over quickly.
- A `440` is never retried immediately. The bot waits 30s, 60s, 120s... (up to 5 min) and, on the 3rd conflict, alerts the main owner. `/admin` shows `Conflict` or `Waiting` for such numbers.
- Only one live socket exists per number, and late events from an old socket are ignored.
- If you still see repeated conflict lines, another program outside the bot is using the same login (Termux or a PC with the same `DATABASE_URL`, an older Render service, or another WhatsApp bot). Stop that one.
- `PAIRING_NUMBER` must be a full number (country code plus number, digits only). A short value like `2547` is now ignored with a clear message.

## If pairing fails
Look at the logs. The bot prints each step:
- `Pairing code for <number>` means a code was made; enter it within a minute or two.
- `pairing code attempt N failed` shows why WhatsApp refused (for example `Connection Closed` or `rate-overlimit`). Wait a few minutes before trying again.
- `connection closed (code): reason` shows why a session dropped. 401 means the account logged the bot out.
- Enter the number with country code and digits only, and use the same number as the WhatsApp account you are linking.
- In WhatsApp use Linked devices > Link a device > Link with phone number instead.

## Reliability
Keys are cached in memory, failed sends are retried from a message cache, group info is cached, and history sync is off. Stray errors are logged instead of crashing the bot.

## Storage
Without `DATABASE_URL`: logins in `./sessions/<number>`, settings in `./data`.
With `DATABASE_URL`: everything is in the table `stacy_wa_auth` (created automatically). Treat the URL and the stored logins like passwords.

## Add a command
Create `commands/hello.js`:

    module.exports = {
      name: "hello",
      category: "fun",
      desc: "Say hi",
      // optional flags: ownerOnly, groupOnly, adminOnly, botAdmin
      async run({ sock, m, jid, reply }) {
        reply("Hi!");
      },
    };

Restart and use `.hello`. Throw `new UserError("message")` (from `lib/errors.js`) to show a friendly error.
