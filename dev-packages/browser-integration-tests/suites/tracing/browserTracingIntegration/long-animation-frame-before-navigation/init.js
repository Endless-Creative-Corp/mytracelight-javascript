import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [
    MyTraceLight.browserTracingIntegration({
      enableLongTask: false,
      enableLongAnimationFrame: true,
      instrumentPageLoad: false,
      enableInp: false,
    }),
  ],
  tracesSampleRate: 1,
});
