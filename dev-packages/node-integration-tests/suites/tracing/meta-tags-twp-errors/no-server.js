const { loggingTransport } = require('@mytracelight-internal/node-integration-tests');
const MyTraceLight = require('@mytracelight/node');

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  transport: loggingTransport,
  beforeSend(event) {
    event.contexts = {
      ...event.contexts,
      traceData: {
        ...MyTraceLight.getTraceData(),
        metaTags: MyTraceLight.getTraceMetaTags(),
      },
    };
    return event;
  },
});

MyTraceLight.captureException(new Error('test error'));
