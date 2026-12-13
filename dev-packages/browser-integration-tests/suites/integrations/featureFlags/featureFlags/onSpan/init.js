import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  sampleRate: 1.0,
  tracesSampleRate: 1.0,
  integrations: [
    MyTraceLight.browserTracingIntegration({ instrumentNavigation: false, instrumentPageLoad: false }),
    MyTraceLight.featureFlagsIntegration(),
  ],
});
