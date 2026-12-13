import { mytracelightRollupPlugin } from "@mytracelight/bundler-plugins/rollup";
import { defineConfig } from "rolldown";
import { mytracelightConfig } from "../configs/basic-sourcemaps.config.js";

export default defineConfig({
  input: "src/basic.js",
  output: {
    file: "out/basic-sourcemaps/basic.js",
    sourcemap: true,
  },
  plugins: [mytracelightRollupPlugin(mytracelightConfig)],
});
