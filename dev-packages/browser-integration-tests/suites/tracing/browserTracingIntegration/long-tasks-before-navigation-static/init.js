import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [
    MyTraceLight.browserTracingIntegration({
      enableLongAnimationFrame: false,
      instrumentPageLoad: false,
      instrumentNavigation: true,
      enableInp: false,
      enableLongTask: true,
    }),
  ],
  tracesSampleRate: 1,
});
