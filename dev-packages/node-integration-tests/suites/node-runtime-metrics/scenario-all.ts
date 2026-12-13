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
      collect: {
        cpuTime: true,
        memExternal: true,
        eventLoopDelayMin: true,
        eventLoopDelayMax: true,
        eventLoopDelayMean: true,
        eventLoopDelayP90: true,
      },
    }),
  ],
});

async function run(): Promise<void> {
  await new Promise<void>(resolve => setTimeout(resolve, 1100));
  await MyTraceLight.flush();
}

// eslint-disable-next-line @typescript-eslint/no-floating-promises
run();
