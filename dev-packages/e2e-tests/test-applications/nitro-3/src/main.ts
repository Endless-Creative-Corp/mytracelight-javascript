import * as MyTraceLight from '@mytracelight/browser';

// Let's us test trace propagation
MyTraceLight.init({
  environment: 'qa',
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  tunnel: 'http://localhost:3031/', // proxy server
  integrations: [MyTraceLight.browserTracingIntegration()],
  tracesSampleRate: 1.0,
});
