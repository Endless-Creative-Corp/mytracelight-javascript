import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  transport: loggingTransport,
  integrations: [
    MyTraceLight.expressIntegration({
      shouldHandleError: error => {
        return error.message === 'error_2';
      },
    }),
  ],
});
