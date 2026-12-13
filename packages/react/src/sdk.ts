import type { BrowserOptions } from '@mytracelight/browser';
import {
  init as browserInit,
  normalizeStringifyValue as browserNormalizeStringifyValue,
  setContext,
} from '@mytracelight/browser';
import type { Client } from '@mytracelight/core';
import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata, setNormalizeStringifier } from '@mytracelight/core';
import { version } from 'react';
import { isSyntheticEvent } from './isSyntheticEvent';

/**
 * Inits the React SDK
 */
export function init(options: BrowserOptions): Client | undefined {
  const opts = {
    ..._INTERNAL_captureOptionsSetByUser(options),
  };

  applySdkMetadata(opts, 'react');
  opts._metadata = {
    ...opts._metadata,
    frameworks: { ...opts._metadata?.frameworks, react: version },
  };
  setContext('react', { version });
  const client = browserInit(opts);

  // Add react-specific stringification
  setNormalizeStringifier(normalizeStringifyValue);

  return client;
}

function normalizeStringifyValue(value: Exclude<unknown, string | number | boolean | null>): string | undefined {
  if (isSyntheticEvent(value)) {
    return '[SyntheticEvent]';
  }
  return browserNormalizeStringifyValue(value);
}
