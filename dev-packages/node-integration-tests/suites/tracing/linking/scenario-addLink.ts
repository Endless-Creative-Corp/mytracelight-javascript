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

const span1 = MyTraceLight.startInactiveSpan({ name: 'span1' });
span1.end();

MyTraceLight.startSpan({ name: 'rootSpan' }, rootSpan => {
  rootSpan.addLink({
    context: span1.spanContext(),
    attributes: { [MYTRACELIGHT_LINK_TYPE]: 'previous_trace' },
  });
});
