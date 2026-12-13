import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [MyTraceLight.browserTracingIntegration()],
  tracePropagationTargets: ['http://mytracelight-test-site.example'],
  // no tracesSampleRate defined means TWP mode
  propagateTraceparent: true,
});
