import { mytracelightRollupPlugin } from "@mytracelight/bundler-plugins/rollup";
import { defineConfig } from "rolldown";
import { mytracelightConfig } from "../configs/bundle-size-optimizations.config.js";

export default defineConfig({
  input: "src/bundle.js",
  output: {
    file: "out/bundle-size-optimizations/bundle.js",
  },
  plugins: [mytracelightRollupPlugin(mytracelightConfig)],
});
