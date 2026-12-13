// Simulates a v10-style `bun --preload` that fully initializes the SDK
// before the config bundled into the server build runs its own `MyTraceLight.init`.
import { bunHttpServerIntegration } from '@mytracelight/bun';
import * as MyTraceLight from '@mytracelight/nuxt';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  tracesSampleRate: 1.0,
  tunnel: 'http://localhost:3031/',
  integrations: [bunHttpServerIntegration()],
});
