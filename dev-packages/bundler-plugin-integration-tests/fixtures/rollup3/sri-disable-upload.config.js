import { mytracelightRollupPlugin } from "@mytracelight/bundler-plugins/rollup";
import { defineConfig } from "rollup";
import { sriHtmlPlugin } from "../configs/sri-rollup-plugin.js";
import { mytracelightConfig } from "../configs/sri-disable-upload.config.js";

export default defineConfig({
  input: "src/dynamic-import.js",
  output: {
    dir: "out/sri-disable-upload",
    format: "es",
    sourcemap: true,
  },
  plugins: [sriHtmlPlugin(), mytracelightRollupPlugin(mytracelightConfig)],
});
