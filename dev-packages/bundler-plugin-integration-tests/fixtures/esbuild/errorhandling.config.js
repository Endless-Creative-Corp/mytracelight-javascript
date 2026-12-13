import * as esbuild from "esbuild";
import { mytracelightEsbuildPlugin } from "@mytracelight/bundler-plugins/esbuild";
import { getErrorHandlingConfig } from "../configs/errorhandling.config.js";

const FAKE_MYTRACELIGHT_PORT = process.env.FAKE_MYTRACELIGHT_PORT || "9876";

await esbuild.build({
  entryPoints: ["./src/basic.js"],
  bundle: true,
  outfile: "./out/errorhandling/basic.js",
  minify: false,
  format: "cjs",
  sourcemap: true,
  plugins: [mytracelightEsbuildPlugin(getErrorHandlingConfig(FAKE_MYTRACELIGHT_PORT))],
});
