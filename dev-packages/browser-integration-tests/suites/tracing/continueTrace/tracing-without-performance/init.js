import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

// In the browser, "tracing without performance" (TwP) means enabling `browserTracingIntegration`
// but not setting `tracesSampleRate`.
MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [MyTraceLight.browserTracingIntegration()],
  tracePropagationTargets: ['http://mytracelight-test-site.example'],
});
