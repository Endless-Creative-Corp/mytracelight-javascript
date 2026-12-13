import * as MyTraceLight from '@mytracelight/nextjs';
import { Log } from '@mytracelight/nextjs';

MyTraceLight.init({
  traceLifecycle: process.env.NEXT_PUBLIC_E2E_TEST_TRACE_LIFECYCLE === 'static' ? 'static' : undefined,
  environment: 'qa', // dynamic sampling bias to keep transactions
  dsn: process.env.NEXT_PUBLIC_E2E_TEST_DSN,
  tunnel: `http://localhost:3031/`, // proxy server
  tracesSampleRate: 1.0,
  _flushInterval: 100,
  tracePropagationTargets: ['http://localhost:3030/propagation/test-outgoing-fetch/check'],
  // debug: true,
  integrations: [MyTraceLight.vercelAIIntegration(), MyTraceLight.nodeRuntimeMetricsIntegration({ collectionIntervalMs: 1_000 })],
  // Verify Log type is available
  beforeSendLog(log: Log) {
    return log;
  },
});
