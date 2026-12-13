import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  transport: loggingTransport,
});

MyTraceLight.setExtra('extra_1', {
  foo: 'bar',
  baz: {
    qux: 'quux',
  },
});

MyTraceLight.setExtra('extra_2', false);

MyTraceLight.captureMessage('multiple_extras');
