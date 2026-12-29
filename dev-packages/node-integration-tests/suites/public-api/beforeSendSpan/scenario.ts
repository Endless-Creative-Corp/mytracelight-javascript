import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  release: '1.0.0',
  beforeSendSpan: span => {
    if (span.name === 'test-child-span') {
      span.name = 'customChildSpanName';
      if (!span.attributes) {
        span.attributes = {};
      }
      span.attributes['mytracelight.custom_attribute'] = 'customAttributeValue';
      // @ts-ignore - technically this is something we have to expect, despite types saying it's invalid
      span.status = 'something';
      span.links = [
        {
          trace_id: '123',
          span_id: '456',
          attributes: {
            'mytracelight.link.type': 'custom_link',
          },
        },
      ];
    }
    return span;
  },
});

MyTraceLight.startSpan({ name: 'test-span', op: 'test' }, () => {
  MyTraceLight.startSpan({ name: 'test-child-span', op: 'test-child' }, () => {
    // noop
  });
});

void MyTraceLight.flush();
