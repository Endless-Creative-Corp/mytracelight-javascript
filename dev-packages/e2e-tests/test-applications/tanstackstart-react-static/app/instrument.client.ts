import * as MyTraceLight from '@mytracelight/tanstackstart-react';

MyTraceLight.init({
  traceLifecycle: 'static',
  environment: 'qa', // dynamic sampling bias to keep transactions
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  tracesSampleRate: 1.0,
  release: 'e2e-test',
  tunnel: 'http://localhost:3031/', // proxy server
});
