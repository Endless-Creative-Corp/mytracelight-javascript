import * as MyTraceLight from '@mytracelight/aws-serverless';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  integrations: [
    MyTraceLight.awsIntegration({
      onSpanStart: (span, { input }) => {
        span.setAttribute(
          'test.start',
          [input.requestMetadata?.privacy, MyTraceLight.getCurrentScope().getScopeData().tags.privacy].join(':'),
        );
      },
      onSpanEnd: (span, _call, { response }) => {
        span.setAttribute('test.end', response?.stopReason ?? 'no response');
      },
    }),
  ],
  transport: loggingTransport,
});
