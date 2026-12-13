import * as MyTraceLight from '@mytracelight/cloudflare';

interface Env {
  MYTRACELIGHT_DSN: string;
}

export default MyTraceLight.withMyTraceLight(
  (env: Env) => ({
    dsn: env.MYTRACELIGHT_DSN,
    attachStacktrace: false,
  }),
  {
    async fetch(request, _env, _ctx) {
      const url = new URL(request.url);

      if (url.pathname === '/post-json') {
        MyTraceLight.captureMessage('POST JSON request');
        return new Response('ok');
      }

      if (url.pathname === '/post-form') {
        MyTraceLight.captureMessage('POST form request');
        return new Response('ok');
      }

      if (url.pathname === '/post-text') {
        MyTraceLight.captureMessage('POST text request');
        return new Response('ok');
      }

      if (url.pathname === '/post-no-body') {
        MyTraceLight.captureMessage('POST no body request');
        return new Response('ok');
      }

      return new Response('Not found', { status: 404 });
    },
  },
);
