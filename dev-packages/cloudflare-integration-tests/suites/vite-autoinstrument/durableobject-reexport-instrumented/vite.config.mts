import { cloudflare } from '@cloudflare/vite-plugin';
import { mytracelightCloudflareVitePlugin } from '@mytracelight/cloudflare/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  // The MyTraceLight plugin runs first so its build-time transform runs over the
  // worker entry — it must skip the imported/re-exported `Counter` (wrapped in
  // `./counter`) and only wrap the plain default export.
  plugins: [cloudflare(), mytracelightCloudflareVitePlugin()],
});
