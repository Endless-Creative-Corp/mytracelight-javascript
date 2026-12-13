import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  integrations: [
    MyTraceLight.mastraIntegration({
      onSpanStart: (span, { span: mastraSpan }) => {
        span.setAttribute('test.start', mastraSpan.type);
      },
      onSpanEnd: (span, _call, { response }) => {
        span.setAttribute('test.end', response?.output !== undefined);
      },
    }),
  ],
});
