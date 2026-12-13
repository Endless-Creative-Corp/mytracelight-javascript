import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
});

MyTraceLight.startSpan({ name: 'GET' }, root => {
  MyTraceLight.startSpan({ name: 'early child' }, () => {});
  root.updateName('GET /users/:id');
  MyTraceLight.startSpan({ name: 'late child' }, () => {});
});

void MyTraceLight.flush();
