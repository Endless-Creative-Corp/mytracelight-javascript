import { mytracelightRollupPlugin } from '@mytracelight/rollup-plugin';
import { defineConfig } from 'rollup';

export default defineConfig({
  input: './src/app.js',
  external: ['@mytracelight/node'],
  plugins: [
    mytracelightRollupPlugin({
      org: process.env.E2E_TEST_MYTRACELIGHT_ORG_SLUG,
      project: process.env.E2E_TEST_MYTRACELIGHT_PROJECT,
      authToken: process.env.E2E_TEST_AUTH_TOKEN,
    }),
  ],
  output: {
    file: './dist/app.js',
    compact: true,
    format: 'cjs',
    sourcemap: 'hidden',
  },
});
