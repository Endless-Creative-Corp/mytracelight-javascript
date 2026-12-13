import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  transport: loggingTransport,
  tracesSampler: () => {
    throw new Error('tracesSampler failed');
  },
});

MyTraceLight.startSpan({ name: 'this should not be sampled because tracesSampler throws' }, () => {
  // no-op
});

// eslint-disable-next-line @typescript-eslint/no-floating-promises
MyTraceLight.flush();
