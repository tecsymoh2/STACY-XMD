const scheduler = require("../lib/scheduler");
const msgStore = require("../lib/msgstore");
const polls = require("../lib/polls");

module.exports = {
  name: "poll",
  category: "tools",
  desc: "Create a poll: poll [30m] [multi] Question | A | B | C",
  async run({ sock, m, jid, args, sessionId, reply, config }) {
    const when = scheduler.parseWhen(args);
    let body = when ? when.rest : args.join(" ");
    if (when?.repeat) return reply("A poll can't repeat.");
    let multi = false;
    if (/^multi\s/i.test(body)) {
      multi = true;
      body = body.replace(/^multi\s+/i, "");
    }
    const parts = body.split("|").map((s) => s.trim()).filter(Boolean);
    if (parts.length < 3 || parts.length > 13) {
      return reply(
        `Usage: ${config.prefix}poll Lunch? | Pizza | Rice | Ugali\n${config.prefix}poll 30m multi Best days? | Sat | Sun\n(2 to 12 options. A time like 30m posts the results automatically.)`
      );
    }
    const [name, ...values] = parts;
    const sent = await sock.sendMessage(jid, {
      poll: { name, values, selectableCount: multi ? values.length : 1 },
    });
    msgStore.add(sent);
    polls.register(jid, sent.key.id);

    if (when) {
      const by = m.key.participant || (m.key.fromMe ? `${sessionId}@s.whatsapp.net` : jid);
      scheduler.add({ kind: "pollresult", session: sessionId, jid, by, at: when.at, text: name, pollId: sent.key.id });
      await reply(`Results will be posted ${scheduler.fmt(when.at)}.`);
    }
  },
};
