import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

const requestHook = (span, sanitizedSqlQuery, connectionContext) => {
  span.setAttributes({
    'custom.requestHook': 'called',
    'custom.requestHook.query': sanitizedSqlQuery,
    'custom.requestHook.database': connectionContext?.ATTR_DB_NAMESPACE,
    'custom.requestHook.host': connectionContext?.ATTR_SERVER_ADDRESS,
    'custom.requestHook.port': connectionContext?.ATTR_SERVER_PORT,
  });
};

// `postgresJsIntegration()` is the diagnostics-channel implementation by default; it forwards the
// `requestHook` to the channel subscriber.
MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  integrations: [MyTraceLight.postgresJsIntegration({ requestHook })],
});
