import * as MyTraceLight from '@mytracelight/aws-serverless';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  dataCollection: { genAI: { inputs: false, outputs: false } },
  integrations: [MyTraceLight.awsIntegration({ recordInputs: true, recordOutputs: true })],
  transport: loggingTransport,
});
