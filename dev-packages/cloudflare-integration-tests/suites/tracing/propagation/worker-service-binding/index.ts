import * as MyTraceLight from '@mytracelight/cloudflare';

interface Env {
  MYTRACELIGHT_DSN: string;
  ANOTHER_WORKER: Fetcher;
}

export default MyTraceLight.withMyTraceLight(
  (env: Env) => ({
    dsn: env.MYTRACELIGHT_DSN,
    tracesSampleRate: 1.0,
    rpcTracePropagationBindings: ['ANOTHER_WORKER'],
  }),
  {
    async fetch(request, env) {
      const response = await env.ANOTHER_WORKER.fetch(new Request('http://fake-host/hello'));
      const text = await response.text();
      return new Response(text);
    },
  } satisfies ExportedHandler<Env>,
);
