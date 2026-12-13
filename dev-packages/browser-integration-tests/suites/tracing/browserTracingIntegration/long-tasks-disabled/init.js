import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [
    MyTraceLight.browserTracingIntegration({
      enableLongTask: false,
      enableLongAnimationFrame: false,
    }),
  ],
  tracesSampleRate: 1,
});
