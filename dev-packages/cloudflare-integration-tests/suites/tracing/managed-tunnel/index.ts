import { getTunnelPath } from '@mytracelight/core';

interface Env {
  MYTRACELIGHT_DSN: string;
}

// A plain worker. The `@mytracelight/cloudflare/vite` plugin wraps it with `withMyTraceLight` at build time,
// with the options from `instrument.server.ts`.
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (new URL(request.url).pathname === '/tunnel-path') {
      return new Response(getTunnelPath(env.MYTRACELIGHT_DSN));
    }

    return new Response('app');
  },
};
