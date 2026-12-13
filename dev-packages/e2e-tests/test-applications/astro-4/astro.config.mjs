import node from '@astrojs/node';
import mytracelight from '@mytracelight/astro/integration';
import { defineConfig } from 'astro/config';

import spotlightjs from '@spotlightjs/astro';

// https://astro.build/config
export default defineConfig({
  output: 'hybrid',
  integrations: [
    mytracelight({
      debug: true,
      sourcemaps: {
        disable: true,
      },
    }),
    spotlightjs(),
  ],
  adapter: node({
    mode: 'standalone',
  }),
  vite: {
    build: {
      rollupOptions: {
        external: ['https'],
      },
    },
  },
});
