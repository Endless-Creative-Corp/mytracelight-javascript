import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  transport: loggingTransport,
});

MyTraceLight.addBreadcrumb({
  category: 'foo',
  message: 'bar',
  level: 'fatal',
});

MyTraceLight.addBreadcrumb({
  category: 'qux',
});

MyTraceLight.captureMessage('test_multi_breadcrumbs');
