import { trace } from '@opentelemetry/api';
import * as MyTraceLight from '@mytracelight/cloudflare';

interface Env {
  MYTRACELIGHT_DSN: string;
}

// Mirrors how the SvelteKit SDK wraps a request on Cloudflare: the `init`-backed wrapper from the
// main entry point, with the OpenTelemetry tracer provider enabled so Kit tracing spans (emitted via
// `startActiveSpan`) end up in the request transaction.
export default {
  async fetch(request, env, ctx) {
    return MyTraceLight._INTERNAL_wrapRequestHandler(
      {
        options: {
          dsn: env.MYTRACELIGHT_DSN,
          tracesSampleRate: 1,
          enableOpenTelemetrySetup: true,
        },
        request,
        context: ctx,
      },
      async () => {
        const tracer = trace.getTracer('sveltekit');

        await tracer.startActiveSpan('sveltekit.handle.root', async handleSpan => {
          await MyTraceLight.startSpan({ name: 'mytracelight child' }, async () => {
            const resolveSpan = tracer.startSpan('sveltekit.resolve', { attributes: { 'http.route': '/' } });
            resolveSpan.end();
          });

          handleSpan.end();
        });

        return new Response('ok');
      },
    );
  },
} satisfies ExportedHandler<Env>;
