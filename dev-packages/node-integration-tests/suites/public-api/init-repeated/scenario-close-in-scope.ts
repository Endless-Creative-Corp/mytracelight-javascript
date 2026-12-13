import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

async function run(): Promise<void> {
  MyTraceLight.init({
    dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
    release: '1.0',
    transport: loggingTransport,
  });

  // The root scope still holds the closed client after this.
  await MyTraceLight.withIsolationScope(() => MyTraceLight.close());

  MyTraceLight.init({
    dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
    release: '2.0',
    transport: loggingTransport,
  });

  MyTraceLight.captureMessage('after close in a child scope and init');
}

run();
