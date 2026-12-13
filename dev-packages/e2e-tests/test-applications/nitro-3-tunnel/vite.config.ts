import { withMyTraceLightConfig } from '@mytracelight/nitro';
import { nitro } from 'nitro/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  // @ts-expect-error The Nitro plugin's types don't accept the config `withMyTraceLightConfig` returns
  plugins: [nitro(withMyTraceLightConfig({ serverDir: './server', baseURL: '/app/' }))],
});
