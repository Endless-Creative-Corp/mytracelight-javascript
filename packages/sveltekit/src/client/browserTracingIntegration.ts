import type { Integration } from '@mytracelight/core';
import { defineIntegration } from '@mytracelight/core';
import { browserTracingIntegration as originalBrowserTracingIntegration } from '@mytracelight/svelte';
// The `mytracelightSvelteKit()` Vite plugin redirects this to the Svelte 4 or Svelte 5 variant per Kit
// version; without the plugin it resolves via `exports` to the Svelte 4 variant, so builds don't break.
import { instrumentSvelteKitTracing } from '@mytracelight/sveltekit/browser-tracing-variant';

function _browserTracingIntegration(
  options: Parameters<typeof originalBrowserTracingIntegration>[0] = {},
): Integration {
  const integration = {
    ...originalBrowserTracingIntegration({
      ...options,
      instrumentNavigation: false,
      instrumentPageLoad: false,
    }),
  };

  return {
    ...integration,
    afterAllSetup: client => {
      integration.afterAllSetup(client);
      instrumentSvelteKitTracing(client, options);
    },
  };
}

/**
 * A custom `BrowserTracing` integration for SvelteKit.
 */
export const browserTracingIntegration: typeof _browserTracingIntegration =
  defineIntegration(_browserTracingIntegration);
