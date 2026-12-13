import { mytracelightRollupPlugin } from "@mytracelight/bundler-plugins/rollup";
import { defineConfig } from "rolldown";
import { mytracelightConfig } from "../configs/build-info.config.js";

export default defineConfig({
  input: "src/basic.js",
  output: {
    file: "out/build-info/basic.js",
  },
  plugins: [mytracelightRollupPlugin(mytracelightConfig)],
});
