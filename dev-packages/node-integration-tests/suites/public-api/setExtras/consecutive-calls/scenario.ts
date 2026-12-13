import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  transport: loggingTransport,
});

MyTraceLight.setExtras({ extra: [] });
MyTraceLight.setExtras({ null: 0 });
MyTraceLight.setExtras({
  obj: {
    foo: ['bar', 'baz', 1],
  },
});
MyTraceLight.setExtras({ [Infinity]: 2 });

MyTraceLight.captureMessage('consecutive_calls');
