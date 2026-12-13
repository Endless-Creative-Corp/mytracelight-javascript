import * as MyTraceLight from '@mytracelight/cloudflare';

interface Env {
  MYTRACELIGHT_DSN: string;
  SERVER_URL: string;
}

export default MyTraceLight.withMyTraceLight(
  (env: Env) => ({
    dsn: env.MYTRACELIGHT_DSN,
    propagateTraceparent: true,
  }),
  {
    async fetch(_request, env, _ctx) {
      await fetch(env.SERVER_URL);
      throw new Error('Test error to capture trace headers');
    },
  },
);
