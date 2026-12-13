import { mytracelightRollupPlugin } from "@mytracelight/bundler-plugins/rollup";
import { defineConfig } from "rolldown";
import { getErrorHandlingConfig } from "../configs/errorhandling.config.js";

const FAKE_MYTRACELIGHT_PORT = process.env["FAKE_MYTRACELIGHT_PORT"] || "9876";

export default defineConfig({
  input: "src/basic.js",
  output: {
    file: "out/errorhandling/basic.js",
    format: "cjs",
    sourcemap: true,
  },
  plugins: [mytracelightRollupPlugin(getErrorHandlingConfig(FAKE_MYTRACELIGHT_PORT))],
});
