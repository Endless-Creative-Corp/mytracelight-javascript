import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  transport: loggingTransport,
  beforeSend() {
    throw new Error('beforeSend failed');
  },
});

MyTraceLight.captureException(new Error('this should get dropped because beforeSend throws'));

// eslint-disable-next-line @typescript-eslint/no-floating-promises
MyTraceLight.flush();
