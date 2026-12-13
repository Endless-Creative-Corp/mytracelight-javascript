import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [MyTraceLight.browserTracingIntegration()],
  tracePropagationTargets: ['mytracelight-test-Site.example/String', /^http:\/\/mytracelight-test-site\.EXAMPLE\/regex/],
  tracesSampleRate: 1,
});
