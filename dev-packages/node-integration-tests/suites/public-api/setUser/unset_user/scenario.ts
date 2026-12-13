import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  transport: loggingTransport,
  attachStacktrace: false,
});

MyTraceLight.captureMessage('no_user');

MyTraceLight.setUser({
  id: 'foo',
  ip_address: 'bar',
  other_key: 'baz',
});

MyTraceLight.captureMessage('user');

MyTraceLight.setUser(null);

MyTraceLight.captureMessage('unset_user');
