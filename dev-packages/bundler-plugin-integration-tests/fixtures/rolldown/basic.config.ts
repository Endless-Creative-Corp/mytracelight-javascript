import { mytracelightRollupPlugin } from "@mytracelight/bundler-plugins/rollup";
import { defineConfig } from "rolldown";
import { mytracelightConfig } from "../configs/basic.config.js";

export default defineConfig({
  input: "src/basic.js",
  output: {
    file: "out/basic/basic.js",
  },
  plugins: [mytracelightRollupPlugin(mytracelightConfig)],
});
