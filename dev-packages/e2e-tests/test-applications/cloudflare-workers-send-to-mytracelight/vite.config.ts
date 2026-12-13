import { cloudflare } from '@cloudflare/vite-plugin';
import { mytracelightCloudflareVitePlugin } from '@mytracelight/cloudflare/vite';
import { defineConfig } from 'vite';

// The MyTraceLight plugin wraps the default export of `src/index.ts` with `withMyTraceLight` at build time and
// takes the options from `src/instrument.server.ts`, so the entry itself stays uninstrumented.
export default defineConfig({
  plugins: [cloudflare(), mytracelightCloudflareVitePlugin()],
});
