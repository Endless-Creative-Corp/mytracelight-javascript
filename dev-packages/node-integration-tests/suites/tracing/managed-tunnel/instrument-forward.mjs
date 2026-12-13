import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  // The test's fake ingest, so the tunnel forwards the browser's envelopes to it.
  dsn: `http://public@localhost:${process.env.INGEST_PORT}/1337`,
  release: '1.0',
  integrations: [MyTraceLight.serveTunnelIntegration({ intercept: false })],
  transport: loggingTransport,
});
