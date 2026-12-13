import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

// `@mytracelight/deno` has the same options in `denoHttpIntegration`.
const httpIntegration = MyTraceLight.httpIntegration ?? MyTraceLight.denoHttpIntegration;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  // disable attaching headers to /test/* endpoints
  tracePropagationTargets: [/^(?!.*test).*$/],
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  integrations: [
    httpIntegration({
      ignoreRequestBody: url => {
        if (url.includes('/test-post-ignore-body')) {
          return true;
        }
        return false;
      },
    }),
  ],
});
