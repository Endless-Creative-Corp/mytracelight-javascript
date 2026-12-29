import { MYTRACELIGHT_SEGMENT_NAME_SOURCE } from '@mytracelight/conventions/attributes';
import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  attachStacktrace: false,
});

// eslint-disable-next-line @typescript-eslint/no-floating-promises
MyTraceLight.startSpan(
  { name: 'initial-name', attributes: { [MYTRACELIGHT_SEGMENT_NAME_SOURCE]: 'url' } },
  async span => {
    MyTraceLight.captureMessage('message-1');

    span.updateName('updated-name-1');
    span.setAttribute(MYTRACELIGHT_SEGMENT_NAME_SOURCE, 'route');

    MyTraceLight.captureMessage('message-2');

    span.updateName('updated-name-2');
    span.setAttribute(MYTRACELIGHT_SEGMENT_NAME_SOURCE, 'custom');

    MyTraceLight.captureMessage('message-3');

    span.end();
  },
);
