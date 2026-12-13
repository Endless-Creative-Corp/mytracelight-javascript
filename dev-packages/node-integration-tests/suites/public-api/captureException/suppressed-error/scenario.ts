import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  transport: loggingTransport,
});

function createResource() {
  return {
    [Symbol.dispose]() {
      throw new Error('error from dispose');
    },
  };
}

function run(): void {
  using _resource = createResource();
  throw new Error('original error');
}

try {
  run();
} catch (error) {
  MyTraceLight.captureException(error);
}
