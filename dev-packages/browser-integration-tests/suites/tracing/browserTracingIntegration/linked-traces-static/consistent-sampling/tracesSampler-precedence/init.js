import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [
    MyTraceLight.browserTracingIntegration({
      linkPreviousTrace: 'in-memory',
      consistentTraceSampling: true,
      enableInp: false,
    }),
  ],
  tracePropagationTargets: ['mytracelight-test-external.io'],
  tracesSampler: ctx => {
    if (ctx.attributes && ctx.attributes['mytracelight.origin'] === 'auto.pageload.browser') {
      return 1;
    }
    if (ctx.name === 'custom root span 1') {
      return 0;
    }
    if (ctx.name === 'custom root span 2') {
      return 1;
    }
    return ctx.inheritOrSampleWith(0);
  },
  debug: true,
});
