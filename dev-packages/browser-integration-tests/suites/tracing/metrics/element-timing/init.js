import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  debug: true,
  // We assert on metric contents, not when they are sent, so a shorter flush interval avoids unnecessary waiting.
  _flushInterval: 100,
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [MyTraceLight.browserTracingIntegration(), MyTraceLight.elementTimingIntegration()],
  tracesSampleRate: 1,
});
