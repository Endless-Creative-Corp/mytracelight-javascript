import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  // We want to ignore redirects for this test
  integrations: [MyTraceLight.browserTracingIntegration({ detectRedirects: false })],
  tracesSampler: ctx => {
    if (ctx.attributes['mytracelight.origin'] === 'auto.pageload.browser') {
      return 0;
    }
    return 1;
  },
});
