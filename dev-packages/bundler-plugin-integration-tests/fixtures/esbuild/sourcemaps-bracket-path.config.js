import * as esbuild from "esbuild";
import { mytracelightEsbuildPlugin } from "@mytracelight/bundler-plugins/esbuild";
import { mytracelightConfig } from "../configs/basic-sourcemaps.config.js";

await esbuild.build({
  entryPoints: { "widget[id]": "./src/basic.js" },
  bundle: true,
  outdir: "./out/sourcemaps-bracket-path",
  minify: false,
  format: "iife",
  sourcemap: true,
  plugins: [mytracelightEsbuildPlugin(mytracelightConfig)],
});
