import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  transport: loggingTransport,
});

MyTraceLight.addEventProcessor(async () => {
  throw new Error('async event processor failed');
});

MyTraceLight.captureException(new Error('this should get dropped because the async event processor rejects'));

// eslint-disable-next-line @typescript-eslint/no-floating-promises
MyTraceLight.flush();
