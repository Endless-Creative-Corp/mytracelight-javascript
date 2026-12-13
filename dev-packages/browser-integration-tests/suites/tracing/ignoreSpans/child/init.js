import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [],
  ignoreSpans: [/ignore/, { op: 'ignored-op' }],
  parentSpanIsAlwaysRootSpan: false,
  tracesSampleRate: 1,
});
