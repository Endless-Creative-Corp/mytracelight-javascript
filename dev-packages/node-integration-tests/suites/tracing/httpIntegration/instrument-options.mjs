import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,

  integrations: [
    MyTraceLight.httpIntegration({
      onSpanCreated: (span, req, res) => {
        span.setAttribute('onSpanCreated', 'yes');
        span.setAttributes({
          'onSpanCreated.reqUrl': req.url,
          'onSpanCreated.reqMethod': req.method,
          'onSpanCreated.resUrl': res.req.url,
          'onSpanCreated.resMethod': res.req.method,
        });
      },
      onSpanEnd: (span, req, res) => {
        span.setAttributes({
          'onSpanEnd.reqUrl': req.url,
          'onSpanEnd.resStatusCode': res.statusCode,
        });
      },
    }),
  ],
});
