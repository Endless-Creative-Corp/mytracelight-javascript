import * as esbuild from "esbuild";
import { mytracelightEsbuildPlugin } from "@mytracelight/bundler-plugins/esbuild";
import { mytracelightConfig } from "../configs/sourcemaps-ignore.config.js";

await esbuild.build({
  entryPoints: ["./src/entry1.js", "./src/entry2.js"],
  bundle: true,
  outdir: "./out/sourcemaps-ignore",
  minify: false,
  format: "esm",
  splitting: true,
  chunkNames: "[name]",
  sourcemap: true,
  plugins: [mytracelightEsbuildPlugin(mytracelightConfig)],
});
