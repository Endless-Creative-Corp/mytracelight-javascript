import { _INTERNAL_captureOptionsSetByUser } from '@mytracelight/core';
import { fetchIntegration } from '@mytracelight/deno';
import type { NodeClient, NodeOptions } from '@mytracelight/node';
import { init as initServer } from './server/sdk';

// oxlint-disable-next-line typescript/no-deprecated
export { default } from './index.server';
export * from './index.server';

/** Inits the MyTraceLight Astro SDK on Deno, with the integrations of `@mytracelight/deno` for what Deno does differently. */
export function init(options: NodeOptions): NodeClient | undefined {
  const userOptions = _INTERNAL_captureOptionsSetByUser(options);
  const userIntegrations = userOptions.integrations;
  return initServer({
    runtime: { name: 'deno', version: process.versions.deno as string },
    ...userOptions,
    integrations: defaults => {
      const integrations = [
        // The `fetch` of Deno is not undici.
        ...defaults.filter(integration => integration.name !== 'NodeFetch'),
        fetchIntegration(),
      ];
      return typeof userIntegrations === 'function'
        ? userIntegrations(integrations)
        : [...integrations, ...(userIntegrations || [])];
    },
  });
}
