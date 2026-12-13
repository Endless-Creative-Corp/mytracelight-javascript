import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  transport: loggingTransport,
  integrations: integrations => integrations.filter(integration => integration.name !== 'Dedupe'),
});

for (let i = 0; i < 2; i++) {
  MyTraceLight.captureException(new Error('duplicate error'));
}
