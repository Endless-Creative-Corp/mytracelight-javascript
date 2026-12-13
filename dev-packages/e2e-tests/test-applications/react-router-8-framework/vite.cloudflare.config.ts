import { cloudflare } from '@cloudflare/vite-plugin';
import { reactRouter } from '@react-router/dev/vite';
import { mytracelightCloudflareVitePlugin } from '@mytracelight/cloudflare/vite';
import { mytracelightReactRouter } from '@mytracelight/react-router/vite';
import { defineConfig } from 'vite';

export default defineConfig(async config => ({
  plugins: [
    cloudflare({ viteEnvironment: { name: 'ssr' } }),
    reactRouter(),
    mytracelightCloudflareVitePlugin(),
    ...((await mytracelightReactRouter(
      { release: { name: 'react-router-8-framework-e2e' }, sourcemaps: { disable: true } },
      config,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    )) as any[]),
  ],
}));
