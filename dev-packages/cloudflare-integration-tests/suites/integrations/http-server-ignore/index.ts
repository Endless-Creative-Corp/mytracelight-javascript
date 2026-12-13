import * as MyTraceLight from '@mytracelight/cloudflare';

interface Env {
  MYTRACELIGHT_DSN: string;
}

export default MyTraceLight.withMyTraceLight(
  (env: Env) => ({
    dsn: env.MYTRACELIGHT_DSN,
    integrations: [
      MyTraceLight.httpServerIntegration({
        ignoreRequestBody: url => url.includes('/health') || url.includes('/upload'),
      }),
    ],
  }),
  {
    async fetch(request, _env, _ctx) {
      const url = new URL(request.url);

      if (url.pathname === '/health') {
        MyTraceLight.captureMessage('Health check');
        return new Response('ok');
      }

      if (url.pathname === '/upload') {
        MyTraceLight.captureMessage('Upload request');
        return new Response('ok');
      }

      if (url.pathname === '/api') {
        MyTraceLight.captureMessage('API request');
        return new Response('ok');
      }

      return new Response('Not found', { status: 404 });
    },
  },
);
