import * as esbuild from "esbuild";
import { mytracelightEsbuildPlugin } from "@mytracelight/bundler-plugins/esbuild";
import { mytracelightConfig } from "../configs/basic.config.js";

await esbuild.build({
  entryPoints: ["./src/basic.js"],
  bundle: true,
  outfile: "./out/basic/basic.js",
  minify: false,
  format: "iife",
  plugins: [mytracelightEsbuildPlugin(mytracelightConfig)],
});
