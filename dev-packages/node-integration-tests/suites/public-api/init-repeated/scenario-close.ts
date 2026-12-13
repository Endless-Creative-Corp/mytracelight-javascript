import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

async function run(): Promise<void> {
  MyTraceLight.init({
    dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
    release: '1.0',
    transport: loggingTransport,
  });

  await MyTraceLight.close();

  MyTraceLight.init({
    dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
    release: '2.0',
    transport: loggingTransport,
  });

  MyTraceLight.captureMessage('after close and init');
}

run();
