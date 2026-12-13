import { mytracelightRollupPlugin } from "@mytracelight/bundler-plugins/rollup";
import { defineConfig } from "rolldown";
import { mytracelightConfig } from "../configs/release-value-with-quotes.config.js";

export default defineConfig({
  input: "src/release-value-with-quotes.js",
  output: {
    file: "out/release-value-with-quotes/bundle.js",
    format: "iife",
  },
  plugins: [mytracelightRollupPlugin(mytracelightConfig)],
});
