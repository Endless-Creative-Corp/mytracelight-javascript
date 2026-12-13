import { mytracelightRollupPlugin } from "@mytracelight/bundler-plugins/rollup";
import { defineConfig } from "rolldown";
import { mytracelightConfig } from "../configs/application-key.config.js";

export default defineConfig({
  input: "src/basic.js",
  output: {
    file: "out/application-key/basic.js",
  },
  plugins: [mytracelightRollupPlugin(mytracelightConfig)],
});
