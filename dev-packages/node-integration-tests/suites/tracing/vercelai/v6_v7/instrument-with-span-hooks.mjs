import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  integrations: [
    MyTraceLight.vercelAIIntegration({
      onSpanStart: (span, { type }) => {
        span.setAttribute('test.start', [type, MyTraceLight.getCurrentScope().getScopeData().tags.privacy].join(':'));
      },
      onSpanEnd: (span, _call, { response }) => {
        const totalTokens = MyTraceLight.spanToJSON(span).attributes['gen_ai.usage.total_tokens'];
        span.setAttribute('test.end', [totalTokens, response ? 'response' : 'no response'].join(':'));
      },
    }),
  ],
});
