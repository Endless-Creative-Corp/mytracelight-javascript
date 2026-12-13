import * as esbuild from "esbuild";
import { mytracelightEsbuildPlugin } from "@mytracelight/bundler-plugins/esbuild";
import { mytracelightConfig } from "../configs/release-value-with-quotes.config.js";

await esbuild.build({
  entryPoints: ["./src/release-value-with-quotes.js"],
  bundle: true,
  outfile: "./out/release-value-with-quotes/bundle.js",
  minify: false,
  format: "iife",
  plugins: [mytracelightEsbuildPlugin(mytracelightConfig)],
});
