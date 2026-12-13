import { defineCloudflareOptions } from '@mytracelight/cloudflare';

// On Cloudflare, the MyTraceLight Nuxt module wraps the Worker with `withMyTraceLight` and these options. Node, Bun and Deno use
// `mytracelight.server.config.ts`.
export default defineCloudflareOptions({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  tracesSampleRate: 1.0,
  enableLogs: true,
  tunnel: 'http://localhost:3031/', // proxy server
  // Several tests trigger the same server error one after another, which Dedupe would drop.
  integrations: integrations => integrations.filter(integration => integration.name !== 'Dedupe'),
});
