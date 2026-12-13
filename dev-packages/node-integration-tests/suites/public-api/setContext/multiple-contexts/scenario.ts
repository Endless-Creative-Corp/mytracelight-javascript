import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  transport: loggingTransport,
});

MyTraceLight.setContext('context_1', {
  foo: 'bar',
  baz: {
    qux: 'quux',
  },
});

MyTraceLight.setContext('context_2', {
  1: 'foo',
  bar: false,
});

MyTraceLight.setContext('context_3', null);

MyTraceLight.captureMessage('multiple_contexts');
