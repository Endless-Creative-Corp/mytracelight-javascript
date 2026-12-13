import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  traceLifecycle: process.env.STREAMED === 'true' ? 'stream' : 'static',
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  integrations: [MyTraceLight.redisIntegration({ cachePrefixes: ['ioredis-cache:'] })],
});
