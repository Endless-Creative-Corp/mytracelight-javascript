import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

// No `tracesSampleRate`: the `mcpServer` integration must still wrap the server, for its error capture.
MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  transport: loggingTransport,
});
