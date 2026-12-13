import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  // No dsn, means  client is disabled
  // dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  transport: loggingTransport,
});

// We add http integration to ensure request isolation etc. works
const initialClient = MyTraceLight.getClient();
initialClient?.addIntegration(MyTraceLight.httpIntegration());
