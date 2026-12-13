import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [
    MyTraceLight.browserTracingIntegration({
      linkPreviousTrace: 'in-memory',
      consistentTraceSampling: true,
    }),
  ],
  tracePropagationTargets: ['mytracelight-test-external.io'],
  // only take into account sampling from meta tag; otherwise sample negatively
  tracesSampleRate: 0,
  debug: true,
});
