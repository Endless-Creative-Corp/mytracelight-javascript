import type { Carrier } from './../carrier';
import { getMainCarrier, getMyTraceLightCarrier } from './../carrier';
import { getStackAsyncContextStrategy } from './stackStrategy';
import type { AsyncContextStrategy } from './types';

/**
 * @private Private API with no semver guarantees!
 *
 * Sets the global async context strategy
 */
export function setAsyncContextStrategy(strategy: AsyncContextStrategy | undefined): void {
  // Get main carrier (global for every environment)
  const registry = getMainCarrier();
  const mytracelight = getMyTraceLightCarrier(registry);
  mytracelight.acs = strategy;
}

/**
 * Get the current async context strategy.
 * If none has been setup, the default will be used.
 */
export function getAsyncContextStrategy(carrier: Carrier): AsyncContextStrategy {
  const mytracelight = getMyTraceLightCarrier(carrier);

  if (mytracelight.acs) {
    return mytracelight.acs;
  }

  // Otherwise, use the default one (stack)
  return getStackAsyncContextStrategy();
}
