// Same as `instrument-orchestrion.mjs`, but configuring the integration the normal way:
// `postgresIntegration({ ignoreConnectSpans: true })`. `postgresIntegration()` is the
// diagnostics-channel implementation by default and forwards the option to it, so connect spans are
// suppressed exactly as on the OTel path.
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';
import * as MyTraceLight from '@mytracelight/node';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  integrations: [MyTraceLight.postgresIntegration({ ignoreConnectSpans: true })],
  transport: loggingTransport,
});
