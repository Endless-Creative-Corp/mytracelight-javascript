import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [MyTraceLight.browserTracingIntegration({ instrumentPageLoad: false, instrumentNavigation: false })],
  tracePropagationTargets: ['http://mytracelight-test-site.example'],
  tracesSampleRate: 1,
  dataCollection: { urlQueryParams: false },
});
