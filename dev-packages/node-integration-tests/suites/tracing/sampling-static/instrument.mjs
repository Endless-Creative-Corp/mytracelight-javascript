import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  tracesSampler: ({ inheritOrSampleWith, name }) => {
    if (name === 'GET /health') {
      return inheritOrSampleWith(0);
    }
    return inheritOrSampleWith(1);
  },
  transport: loggingTransport,
  clientReportFlushInterval: 1_000,
});
