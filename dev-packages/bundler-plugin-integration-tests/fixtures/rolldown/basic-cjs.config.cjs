const { mytracelightRollupPlugin } = require("@mytracelight/bundler-plugins/rollup");
const { defineConfig } = require("rolldown");
const { mytracelightConfig } = require("../configs/basic.config.js");

module.exports = defineConfig({
  input: "src/basic.js",
  output: {
    file: "out/basic-cjs/basic.js",
  },
  plugins: [mytracelightRollupPlugin(mytracelightConfig)],
});
