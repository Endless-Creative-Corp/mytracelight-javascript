import * as MyTraceLight from '@mytracelight/tanstackstart-react';

MyTraceLight.init({
  environment: 'qa', // dynamic sampling bias to keep transactions
  dsn: process.env.E2E_TEST_DSN,
  tunnel: `http://localhost:3031/`, // proxy server
  tracesSampleRate: 1,
});
