import cloudflare from '@astrojs/cloudflare';
import mytracelight from '@mytracelight/astro/integration';
import { mytracelightCloudflareVitePlugin } from '@mytracelight/cloudflare/vite';
import { defineConfig } from 'astro/config';

// Pages needs `@astrojs/cloudflare` 12, which has no `@cloudflare/vite-plugin` for the MyTraceLight plugin to wrap.
const pages = !!process.env.E2E_TEST_CF_PAGES;

export default defineConfig({
  ...(!pages && { base: '/docs', trailingSlash: 'always' }),
  integrations: [mytracelight({ sourcemaps: { disable: true } })],
  output: 'server',
  adapter: cloudflare(),
  vite: { plugins: pages ? [] : [mytracelightCloudflareVitePlugin()] },
});
