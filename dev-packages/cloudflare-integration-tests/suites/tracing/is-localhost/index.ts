import * as MyTraceLight from '@mytracelight/cloudflare';

interface Env {
  MYTRACELIGHT_DSN: string;
}

export default MyTraceLight.withMyTraceLight(
  (env: Env) => ({
    dsn: env.MYTRACELIGHT_DSN,
    tracesSampleRate: 1,
  }),
  {
    async fetch(_request, _env, _ctx) {
      MyTraceLight.startSpan({ name: 'child-span' }, () => {
        // noop
      });
      return Response.json({ status: 'ok' });
    },
  },
);
