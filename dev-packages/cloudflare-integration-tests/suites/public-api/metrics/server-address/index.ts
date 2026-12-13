import * as MyTraceLight from '@mytracelight/cloudflare';

interface Env {
  MYTRACELIGHT_DSN: string;
}

export default MyTraceLight.withMyTraceLight(
  (env: Env) => ({
    dsn: env.MYTRACELIGHT_DSN,
    release: '1.0.0',
    environment: 'test',
    serverName: 'mi-servidor.com',
  }),
  {
    async fetch(_request, _env, _ctx) {
      MyTraceLight.metrics.count('test.counter', 1, { attributes: { endpoint: '/api/test' } });
      await MyTraceLight.flush();
      return new Response('OK');
    },
  },
);
