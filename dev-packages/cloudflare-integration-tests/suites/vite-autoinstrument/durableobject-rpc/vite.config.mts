import { cloudflare } from '@cloudflare/vite-plugin';
import { mytracelightCloudflareVitePlugin } from '@mytracelight/cloudflare/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  // The MyTraceLight transform wraps the entry before the Cloudflare plugin bundles it.
  plugins: [cloudflare(), mytracelightCloudflareVitePlugin()],
});
