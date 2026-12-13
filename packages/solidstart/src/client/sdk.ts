import type { Client, Integration } from '@mytracelight/core';
import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata } from '@mytracelight/core';
import type { BrowserOptions } from '@mytracelight/solid';
import { applyTunnelBasePath } from '../common/tunnel';
import {
  browserTracingIntegration,
  getDefaultIntegrations as getDefaultSolidIntegrations,
  init as initSolidSDK,
} from '@mytracelight/solid';

// Treeshakable guard to remove all code related to tracing
declare const __MYTRACELIGHT_TRACING__: boolean;

/**
 * Initializes the client side of the Solid Start SDK.
 */
export function init(options: BrowserOptions): Client | undefined {
  const opts = {
    defaultIntegrations: getDefaultIntegrations(options),
    ..._INTERNAL_captureOptionsSetByUser(options),
  };

  applyTunnelBasePath(opts);
  applySdkMetadata(opts, 'solidstart', ['solidstart', 'solid']);

  return initSolidSDK(opts);
}

function getDefaultIntegrations(options: BrowserOptions): Integration[] {
  const integrations = getDefaultSolidIntegrations(options);

  // This evaluates to true unless __MYTRACELIGHT_TRACING__ is text-replaced with "false",
  // in which case everything inside will get tree-shaken away
  if (typeof __MYTRACELIGHT_TRACING__ === 'undefined' || __MYTRACELIGHT_TRACING__) {
    // We add the default BrowserTracingIntegration here always.
    // We can do this, even if `solidRouterBrowserTracingIntegration` is
    // supplied as integration in `init` by users because it will win
    // over the default integration by virtue of having the same
    // `BrowserTracing` integration name and being added later.
    integrations.push(browserTracingIntegration());
  }

  return integrations;
}
