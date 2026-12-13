import * as MyTraceLight from '@mytracelight/aws-serverless';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  integrations: [
    MyTraceLight.awsIntegration({
      recordInputs: ({ input }) => input.requestMetadata?.privacy === 'public',
      recordOutputs: () => MyTraceLight.getCurrentScope().getScopeData().tags.privacy === 'public',
    }),
  ],
  transport: loggingTransport,
});
