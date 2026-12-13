import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [MyTraceLight.browserTracingIntegration()],
  tracesSampleRate: 1,
  beforeSendSpan: span => {
    if (span.attributes['sentry.op'] === 'pageload') {
      span.name = 'customPageloadSpanName';
      span.links = [
        {
          context: {
            traceId: '123',
            spanId: '456',
          },
          attributes: {
            'sentry.link.type': 'custom_link',
          },
        },
      ];
      span.attributes['sentry.custom_attribute'] = 'customAttributeValue';
      span.status = 'something';
    }
    return span;
  },
});
