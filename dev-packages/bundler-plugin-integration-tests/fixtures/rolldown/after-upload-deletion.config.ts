import { mytracelightRollupPlugin } from "@mytracelight/bundler-plugins/rollup";
import { defineConfig } from "rolldown";
import { mytracelightConfig } from "../configs/after-upload-deletion.config.js";

export default defineConfig({
  input: "src/basic.js",
  output: {
    file: "out/after-upload-deletion/basic.js",
    sourcemap: true,
  },
  plugins: [mytracelightRollupPlugin(mytracelightConfig)],
});
