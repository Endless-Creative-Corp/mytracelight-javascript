import * as esbuild from "esbuild";
import { mytracelightEsbuildPlugin } from "@mytracelight/bundler-plugins/esbuild";
import { mytracelightConfig } from "../configs/application-key.config.js";

await esbuild.build({
  entryPoints: ["./src/basic.js"],
  bundle: true,
  outfile: "./out/application-key/application-key.js",
  minify: false,
  format: "iife",
  plugins: [mytracelightEsbuildPlugin(mytracelightConfig)],
});
