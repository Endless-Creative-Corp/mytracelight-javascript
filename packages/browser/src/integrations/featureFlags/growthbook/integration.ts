import type { IntegrationFn } from '@mytracelight/core';
import { growthbookIntegration as coreGrowthbookIntegration } from '@mytracelight/core';
import type { GrowthBookClass } from './types';

/**
 * MyTraceLight integration for capturing feature flag evaluations from GrowthBook.
 *
 * See the feature flag documentation: https://develop.sentry.dev/sdk/expected-features/#feature-flags
 *
 * @example
 * ```
 * import { GrowthBook } from '@growthbook/growthbook';
 * import * as MyTraceLight from '@mytracelight/browser';
 *
 * MyTraceLight.init({
 *   dsn: '___PUBLIC_DSN___',
 *   integrations: [MyTraceLight.growthbookIntegration({ growthbookClass: GrowthBook })],
 * });
 *
 * const gb = new GrowthBook();
 * gb.isOn('my-feature');
 * MyTraceLight.captureException(new Error('something went wrong'));
 * ```
 */
export const growthbookIntegration = (({ growthbookClass }: { growthbookClass: GrowthBookClass }) =>
  coreGrowthbookIntegration({ growthbookClass })) satisfies IntegrationFn;
