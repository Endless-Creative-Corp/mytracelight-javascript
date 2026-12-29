import { MYTRACELIGHT_LINK_TYPE } from '@mytracelight/conventions/attributes';
import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  integrations: [],
  transport: loggingTransport,
});

// eslint-disable-next-line @typescript-eslint/no-floating-promises
MyTraceLight.startSpan({ name: 'parent1' }, async parentSpan1 => {
  // eslint-disable-next-line @typescript-eslint/no-floating-promises
  MyTraceLight.startSpan({ name: 'child1.1' }, async childSpan1 => {
    childSpan1.addLink({
      context: parentSpan1.spanContext(),
      attributes: { [MYTRACELIGHT_LINK_TYPE]: 'previous_trace' },
    });

    childSpan1.end();
  });

  // eslint-disable-next-line @typescript-eslint/no-floating-promises
  MyTraceLight.startSpan({ name: 'child1.2' }, async childSpan2 => {
    childSpan2.addLink({
      context: parentSpan1.spanContext(),
      attributes: { [MYTRACELIGHT_LINK_TYPE]: 'previous_trace' },
    });

    childSpan2.end();
  });
});
