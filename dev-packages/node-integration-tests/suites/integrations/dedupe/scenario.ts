import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  transport: loggingTransport,
});

function captureError(): void {
  MyTraceLight.captureException(new Error('duplicate error'));
}

function captureMessage(): void {
  MyTraceLight.captureMessage('duplicate message');
}

// One call site for all captures, so that equal events also have equal stack traces.
for (const capture of [captureError, captureError, captureMessage, captureMessage, captureError]) {
  capture();
}
