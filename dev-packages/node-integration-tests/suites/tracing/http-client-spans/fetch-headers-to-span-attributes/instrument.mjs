import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  dataCollection: {
    httpHeaders: {
      request: { deny: ['x-tenant-id'] },
      response: { deny: ['content-length'] },
    },
  },
  integrations: [
    MyTraceLight.nativeNodeFetchIntegration({
      headersToSpanAttributes: {
        requestHeaders: ['x-test-header', 'authorization', 'x-tenant-id'],
        responseHeaders: ['x-powered-by', 'content-length'],
      },
    }),
  ],
});
