import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  release: '1.0.0',
  traceLifecycle: 'static',
  beforeSendSpan: MyTraceLight.withStaticSpan(span => {
    if (span.description === 'test-child-span') {
      span.description = 'customChildSpanName';
      span.data['mytracelight.custom_attribute'] = 'customAttributeValue';
    }

    if (span.is_segment) {
      span.description = 'customRootSpanName';
      span.data['mytracelight.custom_root_attribute'] = 'customRootAttributeValue';
    }

    return span;
  }),
});

MyTraceLight.startSpan({ name: 'test-span', op: 'test' }, () => {
  MyTraceLight.startSpan({ name: 'test-child-span', op: 'test-child' }, () => {
    // noop
  });
});

void MyTraceLight.flush();
