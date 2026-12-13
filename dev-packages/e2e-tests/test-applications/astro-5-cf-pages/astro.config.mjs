import cloudflare from '@astrojs/cloudflare';
import mytracelight from '@mytracelight/astro/integration';
// @ts-check
import { defineConfig } from 'astro/config';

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
  adapter: cloudflare(),
});
