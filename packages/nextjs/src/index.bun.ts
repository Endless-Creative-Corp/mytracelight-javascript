import { _INTERNAL_captureOptionsSetByUser } from '@mytracelight/core';
import { bunHttpServerIntegration, fetchIntegration } from '@mytracelight/bun';
import type { NodeClient, NodeOptions } from '@mytracelight/node';
import { init as initServer } from './server';

export * from './server';

/** Inits the MyTraceLight Next.js SDK on Bun, with the integrations of `@mytracelight/bun` for what Bun does differently. */
export function init(options: NodeOptions): NodeClient | undefined {
  const userOptions = _INTERNAL_captureOptionsSetByUser(options);
  const userIntegrations = userOptions.integrations;
  return initServer({
    runtime: { name: 'bun', version: process.versions.bun as string },
    ...userOptions,
    integrations: defaults => {
      const integrations = [
        // The `fetch` of Bun is not undici.
        ...defaults.filter(integration => integration.name !== 'NodeFetch'),
        fetchIntegration(),
        // Bun does not publish `http.server.request.start`. Next.js creates its own request spans.
        bunHttpServerIntegration({ spans: false }),
      ];
      return typeof userIntegrations === 'function'
        ? userIntegrations(integrations)
        : [...integrations, ...(userIntegrations || [])];
    },
  });
}
