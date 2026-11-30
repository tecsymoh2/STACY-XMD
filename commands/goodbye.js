const makeGreeting = require("../lib/greeting");

module.exports = makeGreeting({
  name: "goodbye",
  section: "goodbye",
  msgSection: "goodbyeMsg",
  defaultMsg: makeGreeting.DEFAULTS.goodbye,
  desc: "Message when someone leaves (on/off/set <text>)",
});
