import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  integrations: [
    MyTraceLight.nativeNodeFetchIntegration({
      requestHook: (span, req) => {
        span.setAttribute('mytracelight.request.hook', req.path);
      },
      responseHook: (span, { response, request }) => {
        span.setAttribute('mytracelight.response.hook.path', request.path);
        span.setAttribute('mytracelight.response.hook.status_code', response.statusCode);
      },
    }),
  ],
});
