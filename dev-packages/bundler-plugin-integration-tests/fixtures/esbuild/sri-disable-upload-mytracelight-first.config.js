import * as esbuild from "esbuild";
import { mytracelightEsbuildPlugin } from "@mytracelight/bundler-plugins/esbuild";
import { mytracelightConfig } from "../configs/sri-disable-upload.config.js";
import { sriHtmlPlugin } from "./sri-html-plugin.js";

await esbuild.build({
  entryPoints: ["./src/dynamic-import.js"],
  bundle: true,
  splitting: true,
  format: "esm",
  outdir: "./out/sri-disable-upload-mytracelight-first",
  minify: true,
  sourcemap: true,
  plugins: [mytracelightEsbuildPlugin(mytracelightConfig), sriHtmlPlugin()],
});
