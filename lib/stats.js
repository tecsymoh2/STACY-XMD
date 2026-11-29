const started = Date.now();
const per = new Map();
const top = new Map();
const totals = { messages: 0, commands: 0 };

const slot = (id) => {
  if (!per.has(id)) per.set(id, { messages: 0, commands: 0 });
  return per.get(id);
};

module.exports = {
  message(id) {
    slot(id).messages++;
    totals.messages++;
  },
  command(id, name) {
    slot(id).commands++;
    totals.commands++;
    top.set(name, (top.get(name) || 0) + 1);
  },
  snapshot() {
    return {
      started,
      totals: { ...totals },
      per: Object.fromEntries(per),
      top: [...top.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8),
    };
  },
};
