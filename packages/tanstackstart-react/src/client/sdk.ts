import type { Client } from '@mytracelight/core';
import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata } from '@mytracelight/core';
import type { BrowserOptions as ReactBrowserOptions } from '@mytracelight/react';
import { getDefaultIntegrations as getReactDefaultIntegrations, init as initReactSDK } from '@mytracelight/react';
import { applyTunnelRouteOption } from './tunnelRoute';

/**
 * Initializes the TanStack Start React SDK
 *
 * @param options Configuration options for the SDK.
 */
export function init(options: ReactBrowserOptions): Client | undefined {
  const mytracelightOptions: ReactBrowserOptions = {
    defaultIntegrations: [...getReactDefaultIntegrations(options)],
    ..._INTERNAL_captureOptionsSetByUser(options),
  };

  applyTunnelRouteOption(mytracelightOptions);
  applySdkMetadata(mytracelightOptions, 'tanstackstart-react', ['tanstackstart-react', 'react']);

  mytracelightOptions.ignoreSpans = [
    ...(mytracelightOptions.ignoreSpans || []),
    /\/node_modules\//,
    /\/favicon\.ico/,
    /\/@id\//,
    /\/@react-refresh/,
    /\/@tanstack-start\//,
    /\/@fs\//,
    /\/@vite\//,
  ];

  return initReactSDK(mytracelightOptions);
}
