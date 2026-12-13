import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [
    MyTraceLight.browserTracingIntegration({
      onRequestSpanEnd(span, { headers }) {
        if (headers) {
          span.setAttribute('hook.called.response-type', headers.get('x-response-type'));
        }
      },
    }),
  ],
  tracesSampleRate: 1,
});
