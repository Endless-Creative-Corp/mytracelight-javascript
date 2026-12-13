import { mytracelightVitePlugin } from "@mytracelight/bundler-plugins/vite";
import { defineConfig } from "vite";
import { mytracelightConfig } from "../configs/bundle-size-optimizations.config.js";

export default defineConfig({
  build: {
    minify: false,
    rollupOptions: {
      input: "src/bundle.js",
      output: {
        dir: "out/bundle-size-optimizations",
        entryFileNames: "[name].js",
      },
    },
  },
  plugins: [mytracelightVitePlugin(mytracelightConfig)],
});
