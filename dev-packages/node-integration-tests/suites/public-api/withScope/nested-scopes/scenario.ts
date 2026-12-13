import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  transport: loggingTransport,
  attachStacktrace: false,
});

MyTraceLight.setUser({ id: 'qux' });
MyTraceLight.captureMessage('root_before');

MyTraceLight.withScope(scope => {
  scope.setTag('foo', false);
  MyTraceLight.captureMessage('outer_before');

  MyTraceLight.withScope(scope => {
    scope.setTag('bar', 10);
    scope.setUser(null);
    MyTraceLight.captureMessage('inner');
  });

  scope.setUser({ id: 'baz' });
  MyTraceLight.captureMessage('outer_after');
});

MyTraceLight.captureMessage('root_after');
