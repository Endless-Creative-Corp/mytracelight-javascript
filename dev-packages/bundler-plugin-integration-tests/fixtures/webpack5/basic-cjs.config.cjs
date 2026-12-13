const { mytracelightWebpackPlugin } = require("@mytracelight/bundler-plugins/webpack");
const { mytracelightConfig } = require("../configs/basic.config.cjs");
const { resolve } = require("node:path");

module.exports = {
  cache: false,
  entry: "./src/basic.js",
  output: {
    path: resolve("./out/basic-cjs"),
    filename: "basic.js",
  },
  optimization: {
    minimize: false,
  },
  mode: "production",
  plugins: [mytracelightWebpackPlugin(mytracelightConfig)],
};
