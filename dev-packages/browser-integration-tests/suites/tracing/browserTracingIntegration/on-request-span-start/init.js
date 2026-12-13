import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [
    MyTraceLight.browserTracingIntegration({
      onRequestSpanStart(span, { headers }) {
        if (headers) {
          span.setAttribute('hook.called.headers', headers.get('foo'));
        }
      },
    }),
  ],
  tracesSampleRate: 1,
});
