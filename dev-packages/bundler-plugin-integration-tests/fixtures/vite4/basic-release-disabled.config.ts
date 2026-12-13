import { mytracelightVitePlugin } from "@mytracelight/bundler-plugins/vite";
import { defineConfig } from "vite";
import { mytracelightConfig } from "../configs/basic-release-disabled.config.js";

export default defineConfig({
  build: {
    minify: false,
    rollupOptions: {
      input: "src/basic.js",
      output: {
        dir: "out/basic-release-disabled",
        entryFileNames: "[name].js",
      },
    },
  },
  plugins: [mytracelightVitePlugin(mytracelightConfig)],
});
