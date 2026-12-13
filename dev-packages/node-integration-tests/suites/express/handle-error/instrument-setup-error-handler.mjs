import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

// Disable the channel-based `expressIntegration()` so the deprecated `setupExpressErrorHandler`
// middleware is the sole error capturer (mechanism `auto.middleware.express`) — the fallback for
// setups where the channel-based auto capture is unavailable.
MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  transport: loggingTransport,
  integrations: integrations => integrations.filter(integration => integration.name !== 'Express'),
});
