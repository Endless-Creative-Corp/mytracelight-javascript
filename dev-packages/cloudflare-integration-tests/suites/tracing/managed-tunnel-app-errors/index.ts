import { getTunnelPath } from '@mytracelight/core';
import { serveTunnelIntegration } from '@mytracelight/core/server';
import { wrapRequestHandler } from '@mytracelight/cloudflare/request';

interface Env {
  MYTRACELIGHT_DSN: string;
}

export default {
  async fetch(request, env, ctx) {
    return wrapRequestHandler(
      {
        options: {
          dsn: env.MYTRACELIGHT_DSN,
          // The app answers the tunnel requests itself.
          integrations: [serveTunnelIntegration({ intercept: false })],
        },
        request,
        context: ctx,
      },
      () => {
        if (new URL(request.url).pathname === '/tunnel-path') {
          return new Response(getTunnelPath(env.MYTRACELIGHT_DSN));
        }

        throw new Error('The app failed to answer a tunnel request');
      },
    );
  },
} satisfies ExportedHandler<Env>;
