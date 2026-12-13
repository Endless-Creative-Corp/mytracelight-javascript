const { mytracelightRollupPlugin } = require("@mytracelight/bundler-plugins/rollup");
const { defineConfig } = require("rollup");
const { mytracelightConfig } = require("../configs/basic.config.cjs");

module.exports = defineConfig({
  input: "src/basic.js",
  output: {
    file: "out/basic-cjs/basic.js",
  },
  plugins: [mytracelightRollupPlugin(mytracelightConfig)],
});
