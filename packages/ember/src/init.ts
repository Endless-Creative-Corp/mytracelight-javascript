import * as MyTraceLight from '@mytracelight/browser';
import { applySdkMetadata } from '@mytracelight/core';

import type { BrowserOptions } from '@mytracelight/browser';
import type { Client } from '@mytracelight/core';

/**
 * Initialize the MyTraceLight SDK for Ember.
 *
 * This should be called early in your application's startup, typically in app/app.ts
 * before your Application class is defined.
 *
 * @param config - MyTraceLight browser options
 * @returns The MyTraceLight client instance
 *
 * @example
 * ```typescript
 * import * as MyTraceLight from '@mytracelight/ember';
 *
 * MyTraceLight.init({
 *   dsn: 'YOUR_DSN_HERE',
 *   tracesSampleRate: 1.0,
 * });
 * ```
 */
export function init(config?: BrowserOptions): Client | undefined {
  const initConfig = { ...config };

  applySdkMetadata(initConfig, 'ember');

  return MyTraceLight.init(initConfig);
}
