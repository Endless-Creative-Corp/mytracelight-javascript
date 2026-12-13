import { mytracelightBunPlugin } from '@mytracelight/bun/plugin';
import { startMockMyTraceLightServer } from '@mytracelight-internal/test-utils';

// `kept`: the app turns source maps on itself, and MyTraceLight keeps them after the upload.
// `delete-all`: the app turns source maps on itself, and MyTraceLight removes them.
const variant = process.env.E2E_VARIANT;

// Bun builds faster than a separate server process starts, so the server runs in this process.
const mockMyTraceLightServer = startMockMyTraceLightServer({ org: 'test-org' });

try {
  await Bun.build({
    entrypoints: ['src/index.ts'],
    outdir: 'dist',
    target: 'bun',
    // The dynamic import in the entry point becomes a second bundle with its own source map.
    splitting: true,
    sourcemap: variant ? 'linked' : undefined,
    plugins: [
      mytracelightBunPlugin({
        url: mockMyTraceLightServer.url,
        authToken: 'fake-auth-token',
        org: 'test-org',
        project: 'test-project',
        release: { name: 'test-release' },
        debug: true,
        sourcemaps: variant === 'delete-all' ? { delete: true } : undefined,
      }),
    ],
  });
} finally {
  mockMyTraceLightServer.close();
}
