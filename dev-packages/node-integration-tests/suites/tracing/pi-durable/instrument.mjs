import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  ...(process.env.PI_DURABLE_RECORDING === 'off'
    ? { dataCollection: { genAI: { inputs: false, outputs: false } } }
    : {}),
  ...(process.env.PI_DURABLE_RECORDING === 'integration-off'
    ? { integrations: [MyTraceLight.piDurableIntegration({ recordInputs: false, recordOutputs: false })] }
    : {}),
});
