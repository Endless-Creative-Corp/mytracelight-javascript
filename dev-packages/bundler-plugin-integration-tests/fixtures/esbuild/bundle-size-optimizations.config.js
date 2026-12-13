import * as esbuild from "esbuild";
import { mytracelightEsbuildPlugin } from "@mytracelight/bundler-plugins/esbuild";
import { mytracelightConfig } from "../configs/bundle-size-optimizations.config.js";

await esbuild.build({
  entryPoints: ["./src/bundle.js"],
  bundle: true,
  outfile: "./out/bundle-size-optimizations/bundle-size-optimizations.js",
  minify: false,
  format: "iife",
  plugins: [mytracelightEsbuildPlugin(mytracelightConfig)],
});
