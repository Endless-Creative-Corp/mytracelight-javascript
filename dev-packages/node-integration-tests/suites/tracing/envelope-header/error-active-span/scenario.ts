import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  tracePropagationTargets: [/\/v0/, 'v1'],
  tracesSampleRate: 1,
  integrations: [],
  transport: loggingTransport,
});

MyTraceLight.startSpan({ name: 'test span' }, () => {
  MyTraceLight.startSpan({ name: 'test inner span' }, () => {
    MyTraceLight.captureException(new Error('foo'));
  });
});
