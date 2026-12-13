import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [
    MyTraceLight.browserTracingIntegration({
      // To avoid having this test run for 15s
      childSpanTimeout: 4000,
    }),
  ],
  defaultIntegrations: false,
  tracesSampleRate: 1,
});

const activeSpan = MyTraceLight.getActiveSpan();
MyTraceLight.startInactiveSpan({
  name: 'pageload-child-span',
  onlyIfParent: true,
  // Set this to ensure we do not discard this span due to timeout
  startTime: activeSpan && MyTraceLight.spanToJSON(activeSpan).start_timestamp,
});
