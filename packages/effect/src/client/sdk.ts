import type { BrowserOptions } from '@mytracelight/browser';
import { init as initBrowser } from '@mytracelight/browser';
import type { Client } from '@mytracelight/core';
import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata } from '@mytracelight/core';

/**
 * Initializes the MyTraceLight Effect SDK for browser clients.
 *
 * @param options - Configuration options for the SDK
 * @returns The initialized MyTraceLight client, or undefined if initialization failed
 */
export function init(options: BrowserOptions): Client | undefined {
  const opts = {
    ..._INTERNAL_captureOptionsSetByUser(options),
  };

  applySdkMetadata(opts, 'effect', ['effect', 'browser']);

  return initBrowser(opts);
}
