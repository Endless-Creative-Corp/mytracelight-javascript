import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
});

MyTraceLight.startSpan({ name: 'root_span' }, () => {
  MyTraceLight.startSpan(
    {
      name: 'span_1',
      attributes: {
        foo: 'bar',
        baz: [1, 2, 3],
      },
    },
    () => undefined,
  );

  // span_2 doesn't finish
  MyTraceLight.startInactiveSpan({ name: 'span_2' });

  MyTraceLight.startSpan({ name: 'span_3' }, () => {
    // span_4 is the child of span_3 but doesn't finish.
    MyTraceLight.startInactiveSpan({ name: 'span_4', attributes: { qux: 'quux' } });

    // span_5 is another child of span_3 but finishes.
    MyTraceLight.startSpan({ name: 'span_5' }, () => undefined);
  });
});
