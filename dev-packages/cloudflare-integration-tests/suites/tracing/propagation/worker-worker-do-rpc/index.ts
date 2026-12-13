import * as MyTraceLight from '@mytracelight/cloudflare';

interface Env {
  MYTRACELIGHT_DSN: string;
  SUB_WORKER: Fetcher;
}

export default MyTraceLight.withMyTraceLight(
  (env: Env) => ({
    dsn: env.MYTRACELIGHT_DSN,
    tracesSampleRate: 1.0,
    rpcTracePropagationBindings: ['SUB_WORKER'],
  }),
  {
    async fetch(request, env) {
      const url = new URL(request.url);

      if (url.pathname === '/chain') {
        const response = await env.SUB_WORKER.fetch(new Request('http://fake-host/call-do'));
        const text = await response.text();
        return new Response(text);
      }

      return new Response('Not found', { status: 404 });
    },
  } satisfies ExportedHandler<Env>,
);
