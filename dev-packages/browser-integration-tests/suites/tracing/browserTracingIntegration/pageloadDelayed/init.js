import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;
window._testBaseTimestamp = performance.timeOrigin / 1000;

setTimeout(() => {
  window._testTimeoutTimestamp = (performance.timeOrigin + performance.now()) / 1000;
  MyTraceLight.init({
    dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
    integrations: [MyTraceLight.browserTracingIntegration()],
    tracesSampleRate: 1,
  });
}, 250);
