import * as MyTraceLight from '@mytracelight/cloudflare';

interface Env {
  MYTRACELIGHT_DSN: string;
}

export default MyTraceLight.withMyTraceLight(
  (env: Env) => ({
    dsn: env.MYTRACELIGHT_DSN,
    traceLifecycle: 'static',
  }),
  {
    async fetch(_request, _env, _ctx) {
      throw new Error('This is a test error from the Cloudflare integration tests');
    },
  },
);
