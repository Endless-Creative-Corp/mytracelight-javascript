import { mytracelightVitePlugin } from "@mytracelight/bundler-plugins/vite";
import { defineConfig } from "vite";
import { getErrorHandlingConfig } from "../configs/errorhandling.config.js";

const FAKE_MYTRACELIGHT_PORT = process.env.FAKE_MYTRACELIGHT_PORT || "9876";

export default defineConfig({
  build: {
    minify: false,
    sourcemap: true,
    rollupOptions: {
      input: "src/basic.js",
      output: {
        dir: "out/errorhandling",
        entryFileNames: "[name].js",
        format: "cjs",
      },
    },
  },
  plugins: [mytracelightVitePlugin(getErrorHandlingConfig(FAKE_MYTRACELIGHT_PORT))],
});
