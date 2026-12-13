import { mytracelightVitePlugin } from "@mytracelight/bundler-plugins/vite";
import { defineConfig } from "vite";
import { mytracelightConfig } from "../configs/build-info.config.js";

export default defineConfig({
  build: {
    minify: false,
    rollupOptions: {
      input: "src/basic.js",
      output: {
        dir: "out/build-info",
        entryFileNames: "[name].js",
      },
    },
  },
  plugins: [mytracelightVitePlugin(mytracelightConfig)],
});
