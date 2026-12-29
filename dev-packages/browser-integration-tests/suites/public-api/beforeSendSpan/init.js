import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [MyTraceLight.browserTracingIntegration()],
  tracesSampleRate: 1,
  beforeSendSpan: span => {
    if (span.attributes['mytracelight.op'] === 'pageload') {
      span.name = 'customPageloadSpanName';
      span.links = [
        {
          context: {
            traceId: '123',
            spanId: '456',
          },
          attributes: {
            'mytracelight.link.type': 'custom_link',
          },
        },
      ];
      span.attributes['mytracelight.custom_attribute'] = 'customAttributeValue';
      span.status = 'something';
    }
    return span;
  },
});
