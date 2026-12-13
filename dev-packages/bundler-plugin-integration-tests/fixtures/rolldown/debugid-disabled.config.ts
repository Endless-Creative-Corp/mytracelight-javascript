import { mytracelightRollupPlugin } from "@mytracelight/bundler-plugins/rollup";
import { defineConfig } from "rolldown";
import { mytracelightConfig } from "../configs/debugid-disabled.config.js";

export default defineConfig({
  input: "src/basic.js",
  output: {
    file: "out/debugid-disabled/basic.js",
    sourcemap: true,
  },
  plugins: [mytracelightRollupPlugin(mytracelightConfig)],
});
