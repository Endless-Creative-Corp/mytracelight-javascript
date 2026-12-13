import { defineConfig } from 'vite';
import tsConfigPaths from 'vite-tsconfig-paths';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import viteReact from '@vitejs/plugin-react-swc';
import { cloudflare } from '@cloudflare/vite-plugin';
import { mytracelightCloudflareVitePlugin } from '@mytracelight/cloudflare/vite';
import { mytracelightTanstackStart } from '@mytracelight/tanstackstart-react/vite';

export default defineConfig({
  server: {
    port: 3000,
  },
  plugins: [
    cloudflare({ viteEnvironment: { name: 'ssr' } }),
    tsConfigPaths(),
    tanstackStart(),
    // react's vite plugin must come after start's vite plugin
    viteReact(),
    mytracelightTanstackStart({
      mytracelightUrl: 'http://localhost:3032',
      authToken: 'fake-auth-token',
      org: 'test-org',
      project: 'test-project',
      release: { name: 'test-release' },
      reactComponentAnnotation: { enabled: true },
      debug: true,
      tunnelRoute: '/monitoring',
      // Both MyTraceLight plugins inject the orchestrion snippet, and injecting it twice fails the build.
      buildTimeInstrumentation: false,
    }),
    mytracelightCloudflareVitePlugin(),
  ],
});
