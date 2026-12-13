import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [
    MyTraceLight.browserTracingIntegration({
      linkPreviousTrace: 'session-storage',
      consistentTraceSampling: true,
    }),
  ],
  tracePropagationTargets: ['mytracelight-test-external.io'],
  tracesSampler: ({ inheritOrSampleWith }) => {
    return inheritOrSampleWith(0);
  },
  debug: true,
  sendClientReports: true,
});
