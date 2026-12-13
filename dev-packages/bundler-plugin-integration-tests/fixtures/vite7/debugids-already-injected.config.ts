import { mytracelightVitePlugin } from "@mytracelight/bundler-plugins/vite";
import { defineConfig } from "vite";
import { mytracelightConfig } from "../configs/debugids-already-injected.config.js";

export default defineConfig({
  build: {
    minify: false,
    sourcemap: true,
    rollupOptions: {
      input: "src/basic.js",
      output: {
        dir: "out/debugids-already-injected",
        entryFileNames: "[name].js",
        sourcemapDebugIds: true,
      },
    },
  },
  plugins: [mytracelightVitePlugin(mytracelightConfig)],
});
