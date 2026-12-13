import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
});

MyTraceLight.withIsolationScope(isolationScope => {
  isolationScope.setContext('response', { status_code: 200 });
  isolationScope.setContext('cloud_resource', { 'cloud.provider': 'aws', 'cloud.region': 'us-east-1' });
  isolationScope.setContext('profile', { profile_id: 'abc123' });
  isolationScope.setContext('react', { version: '18.2.0' });

  MyTraceLight.startSpan({ name: 'test-span' }, () => {
    // noop
  });
});

void MyTraceLight.flush();
