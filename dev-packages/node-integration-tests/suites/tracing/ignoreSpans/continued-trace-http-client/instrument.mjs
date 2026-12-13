import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  tracesSampleRate: 0,
  transport: loggingTransport,
  ignoreSpans: [{ attributes: { 'url.path': '/outgoing' } }],
  tracePropagationTargets: [process.env.SERVER_URL],
  clientReportFlushInterval: 1_000,
});
