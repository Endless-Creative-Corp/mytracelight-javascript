import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  integrations: [
    MyTraceLight.anthropicAIIntegration({
      onSpanStart: (span, call) => {
        span.setAttribute(
          'test.start',
          [call.request?.metadata?.user_id, MyTraceLight.getCurrentScope().getScopeData().tags.privacy].join(':'),
        );
      },
      onSpanEnd: (span, _call, { response }) => {
        span.setAttribute('test.end', response?.id ?? 'no response');
      },
    }),
  ],
});
