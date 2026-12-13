import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
});

MyTraceLight.startSpan({ name: 'parent' }, () => {
  for (let i = 0; i < 5000; i++) {
    MyTraceLight.startInactiveSpan({ name: `child ${i}` }).end();
  }
});
