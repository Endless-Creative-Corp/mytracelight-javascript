import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@localhost/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
});
