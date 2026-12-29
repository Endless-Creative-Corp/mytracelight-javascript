import { MYTRACELIGHT_SEGMENT_NAME_SOURCE } from '@mytracelight/conventions/attributes';
import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
});

MyTraceLight.startSpan(
  { name: 'test_span', attributes: { [MYTRACELIGHT_SEGMENT_NAME_SOURCE]: 'url' } },
  (span: MyTraceLight.Span) => {
    MyTraceLight.updateSpanName(span, 'new name');
  },
);
