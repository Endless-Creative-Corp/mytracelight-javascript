import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [
    MyTraceLight.browserTracingIntegration({
      idleTimeout: 4000,
      enableLongTask: false,
      enableInp: true,
      instrumentPageLoad: false,
      instrumentNavigation: false,
    }),
  ],
  tracesSampleRate: 1,
});

const client = MyTraceLight.getClient();

// Force page load transaction name to a testable value
MyTraceLight.startBrowserTracingPageLoadSpan(client, {
  name: 'test-route',
  attributes: {
    ['mytracelight.segment.name.source']: 'route',
  },
});
