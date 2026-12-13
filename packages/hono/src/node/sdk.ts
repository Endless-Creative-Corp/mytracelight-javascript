import type { Client } from '@mytracelight/core';
import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata, debug, getClient } from '@mytracelight/core';
import { init as initNode } from '@mytracelight/node';
import type { HonoNodeOptions } from './middleware';
import { buildFilteredIntegrations } from '../shared/buildFilteredIntegrations';
import { LOW_QUALITY_TRANSACTION_PATTERNS } from '../shared/lowQualityTransactionPatterns';

/**
 * Initializes MyTraceLight for Hono running in a Node runtime environment.
 *
 * This function should be called in an `instrument.ts` file loaded via `--import` to set up MyTraceLight globally for the application.
 */
export function init(options: HonoNodeOptions): Client | undefined {
  const existingClient = getClient();
  if (existingClient) {
    existingClient.getOptions().debug && debug.log('MyTraceLight is already initialized, skipping re-initialization.');
    return existingClient;
  }

  applySdkMetadata(options, 'hono', ['hono', 'node']);

  const userOptions = _INTERNAL_captureOptionsSetByUser(options);
  const filteredOptions: HonoNodeOptions = {
    ...userOptions,
    ignoreSpans: [...(options.ignoreSpans || []), ...LOW_QUALITY_TRANSACTION_PATTERNS],
    integrations: buildFilteredIntegrations(userOptions.integrations, false),
  };

  return initNode(filteredOptions);
}
