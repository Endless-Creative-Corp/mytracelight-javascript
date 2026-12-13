import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  environment: 'prod',
  // Disable attaching headers to /express endpoints so that only the outgoing
  // request to `somewhere.not.mytracelight` gets trace propagation.
  tracePropagationTargets: [/^(?!.*express).*$/],
  tracesSampleRate: 1.0,
  traceLifecycle: process.env.TRACE_LIFECYCLE === 'static' ? 'static' : 'stream',
  transport: loggingTransport,
});
