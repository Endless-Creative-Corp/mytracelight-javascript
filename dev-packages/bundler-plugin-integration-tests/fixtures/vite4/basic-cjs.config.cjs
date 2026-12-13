const { mytracelightVitePlugin } = require("@mytracelight/bundler-plugins/vite");
const { defineConfig } = require("vite");
const { mytracelightConfig } = require("../configs/basic.config.js");

module.exports = defineConfig({
  build: {
    minify: false,
    rollupOptions: {
      input: "src/basic.js",
      output: {
        dir: "out/basic-cjs",
        entryFileNames: "[name].js",
      },
    },
  },
  plugins: [mytracelightVitePlugin(mytracelightConfig)],
});
