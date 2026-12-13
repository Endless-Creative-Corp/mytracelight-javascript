import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [
    MyTraceLight.browserTracingIntegration({
      detectRedirects: false,
    }),
  ],
  tracesSampleRate: 1,
});

// trigger redirect immediately
window.history.pushState({}, '', '/sub-page');
