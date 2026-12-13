import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  integrations: [MyTraceLight.redisIntegration({ cachePrefixes: ['dc-cache:'] })],
  ignoreSpans: process.env.IGNORE_CACHE_GET === 'true' ? [{ op: 'cache.get' }] : undefined,
  // so the `ignored` span outcomes flush while the scenario is still running
  clientReportFlushInterval: 1_000,
});
