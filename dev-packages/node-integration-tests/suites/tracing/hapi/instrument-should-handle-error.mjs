import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  integrations: [
    // Drop the "Dropped error" — the default predicate would capture it (it's a 5xx). This custom
    // predicate must win over the default one installed by the earlier `setupHapiErrorHandler` call.
    MyTraceLight.hapiIntegration({
      shouldHandleError: error => error?.message !== 'Dropped error',
    }),
  ],
});
