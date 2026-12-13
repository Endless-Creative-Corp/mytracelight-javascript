import mytracelight from '@mytracelight/astro/integration';
// @ts-check
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import { mytracelightCloudflareVitePlugin } from '@mytracelight/cloudflare/vite';

// https://astro.build/config
export default defineConfig({
  integrations: [
    mytracelight({
      debug: true,
      sourcemaps: {
        disable: true,
      },
    }),
  ],
  output: 'server',
  security: {
    allowedDomains: [{ hostname: 'localhost' }],
  },
  adapter: cloudflare(),
  vite: {
    plugins: [mytracelightCloudflareVitePlugin()],
  },
});
