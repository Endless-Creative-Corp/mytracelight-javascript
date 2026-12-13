import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  tracesSampleRate: 1,
  transport: loggingTransport,
});

MyTraceLight.startSpan({ name: 'some_transaction' }, () => {
  MyTraceLight.setMeasurement('metric.foo', 42, 'ms');
  MyTraceLight.setMeasurement('metric.bar', 1337, 'nanoseconds');
  MyTraceLight.setMeasurement('metric.baz', 99, 's');
  MyTraceLight.setMeasurement('metric.baz', 1, '');
});
