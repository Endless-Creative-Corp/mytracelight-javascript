import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  tracesSampleRate: 1.0,
  integrations: [MyTraceLight.spanStreamingIntegration()],
  transport: loggingTransport,
  release: '1.0.0',
});

MyTraceLight.startSpan({ name: 'test-span', op: 'test' }, segmentSpan => {
  MyTraceLight.startSpan({ name: 'test-child-span', op: 'test-child' }, () => {
    // noop
  });

  const inactiveSpan = MyTraceLight.startInactiveSpan({
    name: 'test-inactive-span',
    links: [{ context: segmentSpan.spanContext(), attributes: { 'mytracelight.link.type': 'some_relation' } }],
  });
  inactiveSpan.end();

  MyTraceLight.startSpanManual({ name: 'test-manual-span' }, span => {
    span.end();
  });
});

void MyTraceLight.flush();
