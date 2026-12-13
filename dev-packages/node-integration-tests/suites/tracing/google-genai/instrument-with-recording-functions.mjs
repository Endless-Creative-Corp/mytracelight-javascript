import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  integrations: [
    MyTraceLight.googleGenAIIntegration({
      recordInputs: ({ operation, request }) =>
        operation === 'generate_content' && !!request?.contents?.startsWith('Public'),
      recordOutputs: () => MyTraceLight.getCurrentScope().getScopeData().tags.privacy === 'public',
    }),
  ],
});
