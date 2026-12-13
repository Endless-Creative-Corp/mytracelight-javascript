import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [MyTraceLight.browserTracingIntegration({ instrumentPageLoad: false, instrumentNavigation: false })],
  tracesSampleRate: 1,
  sendClientReports: true,
});
