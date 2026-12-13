import * as MyTraceLight from '@mytracelight/cloudflare';

interface Env {
  MYTRACELIGHT_DSN: string;
}

// A plain worker. The `@mytracelight/cloudflare/vite` plugin wraps it with `withMyTraceLight` at build time,
// with the options from `instrument.server.ts`.
export default {
  async fetch(): Promise<Response> {
    const userId = 42;
    MyTraceLight.captureMessage(MyTraceLight.parameterize`User ${userId} logged in`);
    return new Response('ok');
  },
} satisfies ExportedHandler<Env>;
