import type { Client } from '@mytracelight/core';
import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata } from '@mytracelight/core';
import { init as reactInit } from '@mytracelight/react';
import type { GatsbyOptions } from './utils/types';

/**
 * Inits the MyTraceLight Gatsby SDK.
 */
export function init(options: GatsbyOptions): Client | undefined {
  applySdkMetadata(options, 'gatsby');
  return reactInit({
    ..._INTERNAL_captureOptionsSetByUser(options),
  });
}
