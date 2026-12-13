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
    ...((await mytracelightReactRouter({ sourcemaps: { disable: true } }, config)) as any[]),
  ],
}));
