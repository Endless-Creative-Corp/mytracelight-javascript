import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@example.com/1',
  tracesSampleRate: process.env.NO_TRACING ? undefined : 1,
  transport: loggingTransport,
});
