import { withMyTraceLight } from '@mytracelight/solidstart/vite';
import { defineConfig } from '@solidjs/start/config';

export default defineConfig(
  withMyTraceLight(
    {
      ssr: false,
      middleware: './src/middleware.ts',
    },
    {
      release: { name: 'test-release' },
    },
  ),
);
