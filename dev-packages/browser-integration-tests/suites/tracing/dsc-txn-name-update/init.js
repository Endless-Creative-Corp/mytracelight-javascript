import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [MyTraceLight.browserTracingIntegration({ instrumentNavigation: false, instrumentPageLoad: false })],
  tracesSampleRate: 1,
  tracePropagationTargets: ['mytracelight-test-site.example'],
  release: '1.1.1',
});
