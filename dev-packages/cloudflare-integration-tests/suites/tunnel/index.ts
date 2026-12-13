import * as MyTraceLight from '@mytracelight/cloudflare';

interface Env {
  MYTRACELIGHT_DSN: string;
}

const handler: ExportedHandler<Env> = MyTraceLight.withMyTraceLight((env: Env) => ({ dsn: env.MYTRACELIGHT_DSN }), {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/dsn') {
      return new Response(env.MYTRACELIGHT_DSN);
    }
    if (pathname === '/done') {
      MyTraceLight.captureMessage('done');
      return new Response('done');
    }

    return (await MyTraceLight.handleTunnelRequestIfMatched(request)) ?? new Response('app');
  },
});

export default {
  async fetch(request, env, ctx) {
    // There's no client before `withMyTraceLight`, so the tunnel has to be named.
    const tunnelResponse = MyTraceLight.handleTunnelRequestIfMatched(request, {
      allowedDsns: [env.MYTRACELIGHT_DSN],
      basePath: '/outside',
    });

    return tunnelResponse ?? handler.fetch!(request, env, ctx);
  },
} satisfies ExportedHandler<Env>;
