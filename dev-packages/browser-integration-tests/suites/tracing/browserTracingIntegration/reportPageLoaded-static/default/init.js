import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;
window._testBaseTimestamp = performance.timeOrigin / 1000;

MyTraceLight.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [MyTraceLight.browserTracingIntegration({ enableReportPageLoaded: true })],
  tracesSampleRate: 1,
  debug: true,
});

setTimeout(() => {
  MyTraceLight.reportPageLoaded();
}, 2500);
