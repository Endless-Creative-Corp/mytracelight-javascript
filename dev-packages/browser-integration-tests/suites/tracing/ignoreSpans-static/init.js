import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  traceLifecycle: 'static',
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [
    MyTraceLight.browserTracingIntegration({
      idleTimeout: 3000,
      finalTimeout: 3000,
      childSpanTimeout: 3000,
    }),
  ],
  ignoreSpans: [/ignore/],
  tracesSampleRate: 1,
  debug: true,
});

const waitFor = time => new Promise(resolve => setTimeout(resolve, time));

MyTraceLight.startSpanManual(
  {
    name: 'take-me',
  },
  async span => {
    await waitFor(500);
    span.end();
  },
);

MyTraceLight.startSpanManual(
  {
    name: 'ignore-me',
  },
  async span => {
    await waitFor(1500);
    span.end();
  },
);

MyTraceLight.startSpanManual(
  {
    name: 'ignore-me-too',
  },
  async span => {
    await waitFor(2500);
    span.end();
  },
);
