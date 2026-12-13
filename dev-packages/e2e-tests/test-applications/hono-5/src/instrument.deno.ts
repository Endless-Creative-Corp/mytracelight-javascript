import * as MyTraceLight from '@mytracelight/deno';

MyTraceLight.init({
  dsn: Deno.env.get('E2E_TEST_DSN'),
  environment: 'qa',
  dataCollection: {},
  tracesSampleRate: 1.0,
  tunnel: 'http://localhost:3031/',
});
