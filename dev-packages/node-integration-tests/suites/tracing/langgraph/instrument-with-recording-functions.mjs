import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  // Spans that ignored the graph's decision would record.
  dataCollection: { genAI: { inputs: true, outputs: true } },
  transport: loggingTransport,
  integrations: [
    MyTraceLight.langGraphIntegration({
      recordInputs: ({ config }) => config?.configurable?.privacy === 'public',
      recordOutputs: () => MyTraceLight.getCurrentScope().getScopeData().tags.privacy === 'public',
    }),
  ],
});
