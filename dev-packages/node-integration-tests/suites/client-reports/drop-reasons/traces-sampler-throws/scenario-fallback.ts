import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  transport: loggingTransport,
  tracesSampleRate: 1,
  tracesSampler: () => {
    throw new Error('tracesSampler failed');
  },
});

MyTraceLight.startSpan({ name: 'sampled via tracesSampleRate fallback' }, () => {
  // no-op
});

// eslint-disable-next-line @typescript-eslint/no-floating-promises
MyTraceLight.flush();
