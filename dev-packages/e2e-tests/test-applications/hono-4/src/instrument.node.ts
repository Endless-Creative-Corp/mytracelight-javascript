import * as MyTraceLight from '@mytracelight/node';

MyTraceLight.init({
  dsn: process.env.E2E_TEST_DSN,
  environment: 'qa',
  tracesSampleRate: 1.0,
  tunnel: 'http://localhost:3031/',
});
