import { SpanKind, trace } from '@opentelemetry/api';
import * as MyTraceLight from '@mytracelight/cloudflare';

interface Env {
  MYTRACELIGHT_DSN: string;
}

export default MyTraceLight.withMyTraceLight(
  (env: Env) => ({
    dsn: env.MYTRACELIGHT_DSN,
    tracesSampleRate: 1.0,
    // Deliberately left unset — the global tracer provider stays OTel's noop, so the spans below
    // must not reach MyTraceLight.
  }),
  {
    async fetch() {
      const tracer = trace.getTracer('integration-test-tracer');

      const inactive = tracer.startSpan('otel inactive', { attributes: { 'test.attribute': 'inactive' } });
      inactive.end();

      await tracer.startActiveSpan(
        'otel parent',
        { kind: SpanKind.CLIENT, attributes: { 'test.attribute': 'parent' } },
        async otelParent => {
          await MyTraceLight.startSpan({ name: 'mytracelight child' }, async () => {
            const otelGrandchild = tracer.startSpan('otel grandchild', {
              attributes: { 'test.attribute': 'grandchild' },
            });
            otelGrandchild.end();
          });

          otelParent.end();
        },
      );

      return new Response('ok');
    },
  } satisfies ExportedHandler<Env>,
);
