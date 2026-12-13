import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [],
  ignoreSpans: [{ attributes: { 'http.response.status_code': 200 } }],
  tracesSampleRate: 1,
  debug: true,
});
