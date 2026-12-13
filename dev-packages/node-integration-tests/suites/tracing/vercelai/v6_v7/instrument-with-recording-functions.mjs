import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  integrations: [
    MyTraceLight.vercelAIIntegration({
      recordInputs: () => MyTraceLight.getCurrentScope().getScopeData().tags.privacy === 'public',
      recordOutputs: ({ type }) =>
        type !== 'generateText' && MyTraceLight.getCurrentScope().getScopeData().tags.privacy === 'public',
    }),
  ],
});
