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

const parentSpan1 = MyTraceLight.startInactiveSpan({ name: 'parent1' });
parentSpan1.end();

// eslint-disable-next-line @typescript-eslint/no-floating-promises
MyTraceLight.startSpan(
  {
    name: 'parent2',
    links: [{ context: parentSpan1.spanContext(), attributes: { [MYTRACELIGHT_LINK_TYPE]: 'previous_trace' } }],
  },
  async () => {
    // eslint-disable-next-line @typescript-eslint/no-floating-promises
    MyTraceLight.startSpan({ name: 'child2.1' }, async childSpan1 => {
      childSpan1.end();
    });
  },
);
