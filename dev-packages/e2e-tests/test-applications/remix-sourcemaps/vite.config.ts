import { vitePlugin as remix } from '@remix-run/dev';
import { mytracelightRemixVitePlugin } from '@mytracelight/remix/vite';
import { defineConfig } from 'vite';

// `manual-upload`: MyTraceLight uploads nothing and keeps the maps it turned on, for an upload with the CLI.
// `delete-all`: the app turns source maps on itself, and MyTraceLight removes them.
const variant = process.env.E2E_VARIANT;

export default defineConfig({
  build: variant === 'delete-all' ? { sourcemap: true } : undefined,
  plugins: [
    remix({
      ignoredRouteFiles: ['**/.*'],
    }),
    mytracelightRemixVitePlugin({
      authToken: process.env.E2E_NO_UPLOAD ? undefined : 'fake-auth-token',
      org: 'test-org',
      project: 'test-project',
      mytracelightUrl: 'http://localhost:3032',
      release: {
        name: 'test-release',
      },
      debug: true,
      sourcemaps:
        variant === 'manual-upload'
          ? { upload: false, delete: false }
          : variant === 'delete-all'
            ? { delete: true }
            : undefined,
    }),
  ],
});
