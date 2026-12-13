import * as esbuild from "esbuild";
import { mytracelightEsbuildPlugin } from "@mytracelight/bundler-plugins/esbuild";
import { mytracelightConfig } from "../configs/after-upload-deletion.config.js";

await esbuild.build({
  entryPoints: ["./src/basic.js"],
  bundle: true,
  outfile: "./out/after-upload-deletion/basic.js",
  minify: false,
  format: "iife",
  sourcemap: true,
  plugins: [mytracelightEsbuildPlugin(mytracelightConfig)],
});
