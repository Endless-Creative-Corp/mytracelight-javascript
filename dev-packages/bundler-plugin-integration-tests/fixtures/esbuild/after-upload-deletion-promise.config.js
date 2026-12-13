import * as esbuild from "esbuild";
import { mytracelightEsbuildPlugin } from "@mytracelight/bundler-plugins/esbuild";
import { getMyTraceLightConfig } from "../configs/after-upload-deletion-promise.config.js";

const outDir = "./out/after-upload-deletion-promise";

await esbuild.build({
  entryPoints: ["./src/basic.js"],
  bundle: true,
  outfile: `${outDir}/basic.js`,
  minify: false,
  format: "iife",
  sourcemap: true,
  plugins: [mytracelightEsbuildPlugin(getMyTraceLightConfig(outDir))],
});
