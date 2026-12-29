import * as MyTraceLight from '@mytracelight/cloudflare';

interface Env {
  MYTRACELIGHT_DSN: string;
  SERVER_URL: string;
}

export default MyTraceLight.withMyTraceLight(
  (env: Env) => ({
    dsn: env.MYTRACELIGHT_DSN,
    tracesSampleRate: 0,
    ignoreSpans: [{ attributes: { 'mytracelight.op': 'http.client' } }],
    tracePropagationTargets: [env.SERVER_URL],
  }),
  {
    async fetch(_request, env, _ctx) {
      await fetch(`${env.SERVER_URL}/outgoing`);
      return Response.json({ status: 'ok' });
    },
  },
);
