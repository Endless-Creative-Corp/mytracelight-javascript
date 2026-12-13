import { mytracelightRollupPlugin } from "@mytracelight/bundler-plugins/rollup";
import { defineConfig } from "rolldown";
import { mytracelightConfig } from "../configs/telemetry.config.js";

export default defineConfig({
  input: "src/basic.js",
  output: {
    file: "out/telemetry/basic.js",
  },
  plugins: [mytracelightRollupPlugin(mytracelightConfig)],
});
