const { UserError } = require("../lib/errors");

module.exports = {
  name: "quote",
  category: "fun",
  desc: "A random inspirational quote",
  async run({ reply }) {
    const res = await fetch("https://zenquotes.io/api/random");
    const q = (await res.json().catch(() => null))?.[0];
    if (!q?.q) throw new UserError("No quote right now. Try again.");
    reply(`💬 "${q.q}"\n\n— ${q.a}`);
  },
};
