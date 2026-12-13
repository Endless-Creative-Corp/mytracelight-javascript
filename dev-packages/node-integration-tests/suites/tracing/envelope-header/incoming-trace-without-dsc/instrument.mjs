import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@o123.ingest.mytracelight.my.id/1337',
  release: '1.0',
  environment: 'prod',
  tracesSampleRate: Number(process.env.TRACES_SAMPLE_RATE),
  traceLifecycle: process.env.TRACE_LIFECYCLE === 'static' ? 'static' : 'stream',
  transport: loggingTransport,
});
