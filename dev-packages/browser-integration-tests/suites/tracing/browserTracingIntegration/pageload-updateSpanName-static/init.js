import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;
window._testBaseTimestamp = performance.timeOrigin / 1000;

MyTraceLight.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [MyTraceLight.browserTracingIntegration()],
  tracesSampleRate: 1,
});
