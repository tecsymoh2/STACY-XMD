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
- AI: ai, vision, tts, voice, transcribe, chatbot
- Media: sticker, toimg, take, textmaker, emojimix, viewonce
- Games: tictactoe, hangman, trivia, truth, dare, 8ball, ship
- Tools: remind, schedule, reminders, unremind, poll, pollresult, seen, chat, location, contact, status, del, react, translate, ss, github, weather, calc
- Fun: joke, fact, quote, flip, dice
- Profile: pp, about, onwa, profile, block, privacy
- Group: tagall, hidetag, staff, topmembers, kick, kickall, add, promote, demote, groupinfo, link, revoke, mute (timed), unmute, silence, unsilence, lock, unlock, antilink, antispam, badword, warn, warns, resetwarn, warnlimit, welcome, goodbye, rules, setname, setdesc, setpp, requests, ephemeral, addmode, approvalmode, join, groupcheck, leave, creategroup, community
- Channels: channel
- Business: catalog, collections, bizinfo (catalog orders are forwarded to your own chat)
- Auto: away, autostatus, autoread, autobio, typing, presence, anticall, antidelete, pmpermit, approve, disapprove
- Finance: pay, payments
- Owner: mode, broadcast, ban, unban, banlist

## Admin dashboard (`/admin`, needs `ADMIN_PASSWORD`)
Linked numbers with online status and counts, restart and unlink, a notice to every linked number, switches to turn any command off for everyone except the main owner, a bot-wide number ban list, recent logs (database URLs are hidden), and a JSON export of settings.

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
