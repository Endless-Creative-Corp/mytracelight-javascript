import type { Client, Integration } from '@mytracelight/core';
import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata } from '@mytracelight/core';
import type { BrowserOptions } from '@mytracelight/svelte';
import { getDefaultIntegrations as getDefaultSvelteIntegrations, init as initSvelteSdk, WINDOW } from '@mytracelight/svelte';
import { applyTunnelBasePath } from '../common/tunnel';
import { browserTracingIntegration as svelteKitBrowserTracingIntegration } from './browserTracingIntegration';

type WindowWithMyTraceLightFetchProxy = typeof WINDOW & {
  _sentryFetchProxy?: typeof fetch;
};

// Treeshakable guard to remove all code related to tracing
declare const __MYTRACELIGHT_TRACING__: boolean;

/**
 * Initialize the client side of the MyTraceLight SvelteKit SDK.
 *
 * @param options Configuration options for the SDK.
 */
export function init(options: BrowserOptions): Client | undefined {
  const opts = {
    defaultIntegrations: getDefaultIntegrations(options),
    ..._INTERNAL_captureOptionsSetByUser(options),
  };

  applySdkMetadata(opts, 'sveltekit', ['sveltekit', 'svelte']);
  applyTunnelBasePath(opts);

  // 1. Switch window.fetch to our fetch proxy we injected earlier
  const actualFetch = switchToFetchProxy();

  // 2. Initialize the SDK which will instrument our proxy
  const client = initSvelteSdk(opts);

  // 3. Restore the original fetch now that our proxy is instrumented
  if (actualFetch) {
    restoreFetch(actualFetch);
  }

  return client;
}

function getDefaultIntegrations(options: BrowserOptions): Integration[] | undefined {
  // This evaluates to true unless __MYTRACELIGHT_TRACING__ is text-replaced with "false",
  // in which case everything inside will get tree-shaken away
  if (typeof __MYTRACELIGHT_TRACING__ === 'undefined' || __MYTRACELIGHT_TRACING__) {
    return [...getDefaultSvelteIntegrations(options), svelteKitBrowserTracingIntegration()];
  }

  return getDefaultSvelteIntegrations(options);
}

/**
 * During server-side page load, we injected a <script> that wraps `window.fetch` so that
 * before a `fetch` call is forwarded to the original `window.fetch`, a function we control
 * is also invoked. This function is put onto the global object (`window._sentryFetchProxy`)
 * so that we can access it here.
 *
 * In this function we briefly set our fetch proxy as `window.fetch` so that the SDK can
 * instrument it.
 *
 * After initializing the SDK, `restoreFetch` must be called to put back whatever was on `window.fetch` before.
 *
 * @see ../server/handle.ts (https://github.com/Endless-Creative-Corp/mytracelight-javascript/blob/8d92180c900c2ac98fd127d53703a415c1f191dd/packages/sveltekit/src/server/handle.ts#L60-L81)
 *
 * @returns the function that was previously on `window.fetch`.
 */
function switchToFetchProxy(): typeof fetch | undefined {
  const globalWithMyTraceLightFetchProxy: WindowWithMyTraceLightFetchProxy = WINDOW;

  // eslint-disable-next-line @typescript-eslint/unbound-method
  const actualFetch = globalWithMyTraceLightFetchProxy.fetch;

  if (globalWithMyTraceLightFetchProxy._sentryFetchProxy && actualFetch) {
    globalWithMyTraceLightFetchProxy.fetch = globalWithMyTraceLightFetchProxy._sentryFetchProxy;
    return actualFetch;
  }
  return undefined;
}

/**
 * Restores the function @param actualFetch to `window.fetch`
 * and puts our fetch proxy back onto `window._sentryFetchProxy`.
 */
function restoreFetch(actualFetch: typeof fetch): void {
  const globalWithMyTraceLightFetchProxy: WindowWithMyTraceLightFetchProxy = WINDOW;

  // eslint-disable-next-line @typescript-eslint/unbound-method
  globalWithMyTraceLightFetchProxy._sentryFetchProxy = globalWithMyTraceLightFetchProxy.fetch;
  globalWithMyTraceLightFetchProxy.fetch = actualFetch;
}
