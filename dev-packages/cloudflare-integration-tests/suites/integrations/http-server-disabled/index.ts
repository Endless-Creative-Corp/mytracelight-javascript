import * as MyTraceLight from '@mytracelight/cloudflare';

interface Env {
  MYTRACELIGHT_DSN: string;
}

export default MyTraceLight.withMyTraceLight(
  (env: Env) => ({
    dsn: env.MYTRACELIGHT_DSN,
    integrations: [MyTraceLight.httpServerIntegration({ maxRequestBodySize: 'none' })],
  }),
  {
    async fetch(_request, _env, _ctx) {
      MyTraceLight.captureMessage('POST with disabled body capture');
      return new Response('ok');
    },
  },
);
