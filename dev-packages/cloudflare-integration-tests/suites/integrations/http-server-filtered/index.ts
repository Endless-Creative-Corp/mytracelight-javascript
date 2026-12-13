import * as MyTraceLight from '@mytracelight/cloudflare';

interface Env {
  MYTRACELIGHT_DSN: string;
}

export default MyTraceLight.withMyTraceLight(
  (env: Env) => ({
    dsn: env.MYTRACELIGHT_DSN,
    integrations: integrations => integrations.filter(i => i.name !== 'HttpServer'),
  }),
  {
    async fetch(_request, _env, _ctx) {
      MyTraceLight.captureMessage('POST with filtered integration');
      return new Response('ok');
    },
  },
);
