import * as MyTraceLight from '@mytracelight/cloudflare';

interface Env {
  MYTRACELIGHT_DSN: string;
  ALLOWED_DSNS: string;
  TUNNEL_PATH: string;
}

export default MyTraceLight.withMyTraceLight(
  (env: Env) => ({
    dsn: env.MYTRACELIGHT_DSN,
    integrations: [MyTraceLight.serveTunnelIntegration({ allowedDsns: env.ALLOWED_DSNS.split(',') })],
  }),
  {
    async fetch(request, env) {
      const { pathname } = new URL(request.url);
      if (pathname === '/health') {
        return new Response('ok');
      }
      if (pathname === '/done') {
        MyTraceLight.captureMessage('done');
        return new Response('done');
      }
      // The app's own handler on the tunnel path, which the runtime answers before it.
      if (pathname === env.TUNNEL_PATH) {
        return new Response('app tunnel handler', { status: 418 });
      }

      return new Response('not found', { status: 404 });
    },
  } satisfies ExportedHandler<Env>,
);
