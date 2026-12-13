import { vitePlugin as remix } from '@remix-run/dev';
import { mytracelightRemixVitePlugin } from '@mytracelight/remix/vite';
import { defineConfig } from 'vite';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig({
  plugins: [
    remix({
      ignoredRouteFiles: ['**/.*'],
    }),
    mytracelightRemixVitePlugin(),
    tsconfigPaths(),
  ],
});
