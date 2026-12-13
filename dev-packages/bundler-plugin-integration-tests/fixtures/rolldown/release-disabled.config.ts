import { mytracelightRollupPlugin } from "@mytracelight/bundler-plugins/rollup";
import { defineConfig } from "rolldown";
import { mytracelightConfig } from "../configs/release-disabled.config.js";

export default defineConfig({
  input: "src/basic.js",
  output: {
    file: "out/release-disabled/basic.js",
  },
  plugins: [mytracelightRollupPlugin(mytracelightConfig)],
});
