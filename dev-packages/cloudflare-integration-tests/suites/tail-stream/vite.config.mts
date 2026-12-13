import { cloudflare } from '@cloudflare/vite-plugin';
import { mytracelightCloudflareVitePlugin } from '@mytracelight/cloudflare/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    cloudflare({ auxiliaryWorkers: [{ configPath: './wrangler-producer.jsonc' }] }),
    mytracelightCloudflareVitePlugin(),
  ],
});
