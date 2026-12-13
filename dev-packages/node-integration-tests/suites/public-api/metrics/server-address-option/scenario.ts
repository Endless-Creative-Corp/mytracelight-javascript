import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0.0',
  environment: 'test',
  serverName: 'mi-servidor.com',
  transport: loggingTransport,
});

async function run(): Promise<void> {
  MyTraceLight.metrics.count('test.counter', 1, { attributes: { endpoint: '/api/test' } });

  await MyTraceLight.flush();
}

// eslint-disable-next-line @typescript-eslint/no-floating-promises
run();
