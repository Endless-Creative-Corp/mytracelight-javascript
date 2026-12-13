import { mytracelightRollupPlugin } from "@mytracelight/bundler-plugins/rollup";
import { defineConfig } from "rolldown";
import { mytracelightConfig } from "../configs/module-metadata.config.js";

export default defineConfig({
  input: "src/basic.js",
  output: {
    file: "out/module-metadata/basic.js",
  },
  plugins: [mytracelightRollupPlugin(mytracelightConfig)],
});
