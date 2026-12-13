import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  // in browser TwP means not setting tracesSampleRate but adding browserTracingIntegration,
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [MyTraceLight.browserTracingIntegration()],
  tracePropagationTargets: ['http://mytracelight-test-site.example'],
  propagateTraceparent: true,
});
