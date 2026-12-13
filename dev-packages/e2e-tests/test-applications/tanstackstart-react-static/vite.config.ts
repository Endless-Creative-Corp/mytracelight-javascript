import { defineConfig } from 'vite';
import tsConfigPaths from 'vite-tsconfig-paths';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import viteReact from '@vitejs/plugin-react-swc';
import { nitro } from 'nitro/vite';
import { mytracelightTanstackStart } from '@mytracelight/tanstackstart-react/vite';

export default defineConfig({
  server: {
    port: 3000,
  },
  plugins: [
    tsConfigPaths(),
    // Non-default `srcDirectory` moves the generated route tree, which route parametrization has to find
    tanstackStart({ srcDirectory: 'app' }),
    nitro(),
    // react's vite plugin must come after start's vite plugin
    viteReact(),
    mytracelightTanstackStart({
      org: process.env.E2E_TEST_MYTRACELIGHT_ORG_SLUG,
      project: process.env.E2E_TEST_MYTRACELIGHT_PROJECT,
      authToken: process.env.E2E_TEST_AUTH_TOKEN,
      debug: true,
    }),
  ],
});
