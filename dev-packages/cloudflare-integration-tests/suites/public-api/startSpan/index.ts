import * as MyTraceLight from '@mytracelight/cloudflare';

interface Env {
  MYTRACELIGHT_DSN: string;
}

export default MyTraceLight.withMyTraceLight(
  (env: Env) => ({
    dsn: env.MYTRACELIGHT_DSN,
    tracesSampleRate: 1.0,
    release: '1.0.0',
  }),
  {
    async fetch(_request, _env, _ctx) {
      MyTraceLight.startSpan({ name: 'test-span', op: 'test' }, segmentSpan => {
        MyTraceLight.startSpan({ name: 'test-child-span', op: 'test-child' }, () => {
          // noop
        });

        const inactiveSpan = MyTraceLight.startInactiveSpan({ name: 'test-inactive-span' });
        inactiveSpan.addLink({
          context: segmentSpan.spanContext(),
          attributes: { 'mytracelight.link.type': 'some_relation' },
        });
        inactiveSpan.end();

        MyTraceLight.startSpanManual({ name: 'test-manual-span' }, span => {
          span.end();
        });
      });

      return new Response('OK');
    },
  },
);
