import type { Client } from '@mytracelight/core';
import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata, consoleSandbox, getClient } from '@mytracelight/core';
import { init as initDeno } from '@mytracelight/deno';
import type { HonoDenoOptions } from './middleware';
import { buildFilteredIntegrations } from '../shared/buildFilteredIntegrations';
import { LOW_QUALITY_TRANSACTION_PATTERNS } from '../shared/lowQualityTransactionPatterns';

/**
 * Initializes MyTraceLight for Hono running in a Deno runtime environment.
 *
 * In general, it is recommended to initialize MyTraceLight via the `mytracelight()` middleware, as it sets up everything by default and calls `init` internally.
 *
 * When manually calling `init`, add the `honoIntegration` to the `integrations` array to set up the Hono integration.
 */
export function init(options: HonoDenoOptions): Client | undefined {
  const existingClient = getClient();
  if (existingClient) {
    consoleSandbox(() => {
      console.warn(
        '[MyTraceLight] MyTraceLight is already initialized. MyTraceLight should only be initialized once, through the `mytracelight()` middleware. Remove the `MyTraceLight.init()` call, if one exists.',
      );
    });
    // Re-initializing would replace the client and drop anything buffered on it
    return existingClient;
  }

  applySdkMetadata(options, 'hono', ['hono', 'deno']);

  const userOptions = _INTERNAL_captureOptionsSetByUser(options);
  const filteredOptions: HonoDenoOptions = {
    ...userOptions,
    ignoreSpans: [...(options.ignoreSpans || []), ...LOW_QUALITY_TRANSACTION_PATTERNS],
    // Remove Hono from the SDK defaults to prevent double instrumentation: @mytracelight/deno
    integrations: buildFilteredIntegrations(userOptions.integrations, false),
  };

  return initDeno(filteredOptions);
}
