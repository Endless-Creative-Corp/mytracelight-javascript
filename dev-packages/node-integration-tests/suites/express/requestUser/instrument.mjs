import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  transport: loggingTransport,
  debug: true,
  // With tracing off, `expressIntegration()` is not a default integration, so opt in explicitly to
  // get automatic error capture.
  integrations: [MyTraceLight.expressIntegration()],
});
