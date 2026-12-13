import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  integrations: [
    MyTraceLight.piDurableIntegration({
      onSpanStart: (span, call) => {
        span.setAttribute('test.start', call.operation === 'chat' ? 'chat' : call.args.city);
      },
      onSpanEnd: (span, call, { response }) => {
        span.setAttribute('test.end', call.operation === 'chat' ? response?.stopReason : response?.output?.[0]?.text);
      },
    }),
  ],
});
