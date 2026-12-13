import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  tracesSampler: ({ inheritOrSampleWith, attributes }) => {
    // The span name is low cardinality with span streaming, so match on `url.path` instead.
    if (attributes?.['url.path'] === '/health') {
      return inheritOrSampleWith(0);
    }
    return inheritOrSampleWith(1);
  },
  transport: loggingTransport,
  clientReportFlushInterval: 1_000,
});
