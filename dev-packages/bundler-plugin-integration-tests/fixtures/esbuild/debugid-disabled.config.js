import * as esbuild from "esbuild";
import { mytracelightEsbuildPlugin } from "@mytracelight/bundler-plugins/esbuild";
import { mytracelightConfig } from "../configs/debugid-disabled.config.js";

await esbuild.build({
  entryPoints: ["./src/basic.js"],
  bundle: true,
  outfile: "./out/debugid-disabled/debugid-disabled.js",
  minify: false,
  format: "iife",
  plugins: [mytracelightEsbuildPlugin(mytracelightConfig)],
});
