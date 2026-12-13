import node from '@astrojs/node';
import mytracelight from '@mytracelight/astro/integration';
import { defineConfig } from 'astro/config';

export default defineConfig({
  base: '/docs',
  trailingSlash: 'always',
  integrations: [mytracelight({ sourcemaps: { disable: true } })],
  output: 'server',
  adapter: node({ mode: 'standalone' }),
});
