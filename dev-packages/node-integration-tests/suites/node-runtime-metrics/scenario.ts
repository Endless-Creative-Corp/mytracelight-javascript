import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0.0',
  environment: 'test',
  transport: loggingTransport,
  integrations: [
    MyTraceLight.nodeRuntimeMetricsIntegration({
      collectionIntervalMs: 1000,
    }),
  ],
});

async function run(): Promise<void> {
  // Wait long enough for the collection interval to fire at least once.
  await new Promise<void>(resolve => setTimeout(resolve, 1100));
  await MyTraceLight.flush();
}

// eslint-disable-next-line @typescript-eslint/no-floating-promises
run();
