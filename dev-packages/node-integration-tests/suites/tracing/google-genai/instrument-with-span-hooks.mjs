import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  integrations: [
    MyTraceLight.googleGenAIIntegration({
      onSpanStart: (span, { request }) => {
        span.setAttribute(
          'test.start',
          [request?.model, MyTraceLight.getCurrentScope().getScopeData().tags.privacy].join(':'),
        );
      },
      onSpanEnd: (span, _call, { response }) => {
        span.setAttribute('test.end', response?.text ?? 'no response');
      },
    }),
  ],
});
