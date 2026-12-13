import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  integrations: [
    MyTraceLight.fastifyIntegration({
      shouldHandleError: (_error, request, _reply) => {
        if (request.routeOptions?.url?.includes('/test-error-not-captured')) {
          // Errors from this path will not be captured by MyTraceLight
          return false;
        }

        return true;
      },
    }),
  ],
});
