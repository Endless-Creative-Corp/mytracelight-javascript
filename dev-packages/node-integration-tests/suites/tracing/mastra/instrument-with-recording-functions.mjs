import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  integrations: [
    MyTraceLight.mastraIntegration({
      recordInputs: ({ span }) => span.type === 'agent_run',
      // Mastra sets `output` only when the span ends, so this records outputs only if decided at start.
      recordOutputs: ({ span }) => span.output === undefined,
    }),
  ],
});
