const makeGreeting = require("../lib/greeting");

module.exports = makeGreeting({
  name: "welcome",
  section: "welcome",
  msgSection: "welcomeMsg",
  defaultMsg: makeGreeting.DEFAULTS.welcome,
  desc: "Greet new members (on/off/set <text>)",
});
