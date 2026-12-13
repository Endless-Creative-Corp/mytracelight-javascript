import * as MyTraceLight from '@mytracelight/astro';

MyTraceLight.init({
  dsn: 'http://public@localhost:3031/1337',
  tunnel: true,
  integrations: [MyTraceLight.browserTracingIntegration()],
  tracesSampleRate: 1,
});
