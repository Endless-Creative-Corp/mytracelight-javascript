import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  transport: loggingTransport,
});

MyTraceLight.setExtra('foo', {
  foo: 'bar',
  baz: {
    qux: 'quux',
  },
});
MyTraceLight.captureMessage('simple_extra');
