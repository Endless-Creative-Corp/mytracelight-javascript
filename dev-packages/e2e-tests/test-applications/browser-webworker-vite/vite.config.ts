import { mytracelightVitePlugin } from '@mytracelight/vite-plugin';
import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    sourcemap: 'hidden',
    envPrefix: ['PUBLIC_'],
  },

  plugins: [
    mytracelightVitePlugin({
      org: process.env.E2E_TEST_MYTRACELIGHT_ORG_SLUG,
      project: process.env.E2E_TEST_MYTRACELIGHT_PROJECT,
      authToken: process.env.E2E_TEST_AUTH_TOKEN,
      applicationKey: 'browser-webworker-vite',
    }),
  ],

  worker: {
    plugins: () => [
      ...mytracelightVitePlugin({
        org: process.env.E2E_TEST_MYTRACELIGHT_ORG_SLUG,
        project: process.env.E2E_TEST_MYTRACELIGHT_PROJECT,
        authToken: process.env.E2E_TEST_AUTH_TOKEN,
        applicationKey: 'browser-webworker-vite',
      }),
    ],
  },

  envPrefix: ['PUBLIC_'],
});
