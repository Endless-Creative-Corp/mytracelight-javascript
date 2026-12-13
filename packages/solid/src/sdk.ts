import type { BrowserOptions } from '@mytracelight/browser';
import { init as browserInit } from '@mytracelight/browser';
import type { Client } from '@mytracelight/core';
import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata } from '@mytracelight/core';

/**
 * Initializes the Solid SDK
 */
export function init(options: BrowserOptions): Client | undefined {
  const opts = {
    ..._INTERNAL_captureOptionsSetByUser(options),
  };

  applySdkMetadata(opts, 'solid');

  return browserInit(opts);
}
