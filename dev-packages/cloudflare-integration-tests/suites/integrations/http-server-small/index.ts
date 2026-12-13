import * as MyTraceLight from '@mytracelight/cloudflare';

interface Env {
  MYTRACELIGHT_DSN: string;
}

export default MyTraceLight.withMyTraceLight(
  (env: Env) => ({
    dsn: env.MYTRACELIGHT_DSN,
    integrations: [MyTraceLight.httpServerIntegration({ maxRequestBodySize: 'small' })],
  }),
  {
    async fetch(request, _env, _ctx) {
      const url = new URL(request.url);

      if (url.pathname === '/small-body') {
        MyTraceLight.captureMessage('Small body request');
        return new Response('ok');
      }

      if (url.pathname === '/large-body') {
        MyTraceLight.captureMessage('Large body request');
        return new Response('ok');
      }

      return new Response('Not found', { status: 404 });
    },
  },
);
