import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [MyTraceLight.browserTracingIntegration()],
  ignoreSpans: [/ignored-click-listener/],
  parentSpanIsAlwaysRootSpan: false,
  tracePropagationTargets: ['mytracelight-test-external.io'],
  tracesSampleRate: 0,
});
