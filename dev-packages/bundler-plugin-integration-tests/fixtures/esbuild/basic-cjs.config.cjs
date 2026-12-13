const esbuild = require("esbuild");
const { mytracelightEsbuildPlugin } = require("@mytracelight/bundler-plugins/esbuild");
const { mytracelightConfig } = require("../configs/basic.config.cjs");

esbuild.build({
  entryPoints: ["./src/basic.js"],
  bundle: true,
  outfile: "./out/basic-cjs/basic.js",
  minify: false,
  format: "iife",
  plugins: [mytracelightEsbuildPlugin(mytracelightConfig)],
});
