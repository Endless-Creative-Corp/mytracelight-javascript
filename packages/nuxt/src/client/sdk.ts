import {
  getDefaultIntegrations as getBrowserDefaultIntegrations,
  init as initBrowser,
  WINDOW,
} from '@mytracelight/browser';
import { URL_FULL } from '@mytracelight/conventions/attributes';
import { HTTP_CLIENT } from '@mytracelight/conventions/op';
import type { Client } from '@mytracelight/core';
import {
  _INTERNAL_captureOptionsSetByUser,
  applySdkMetadata,
  DEFAULT_ENVIRONMENT,
  DEV_ENVIRONMENT,
  escapeStringForRegex,
} from '@mytracelight/core';
import { getNuxtPublicBuildAssetsUrl } from '../common/buildAssets';
import { applyNuxtTunnelBasePath } from '../common/tunnel';
import type { MyTraceLightNuxtClientOptions } from '../common/types';

/**
 * Initializes the client-side of the Nuxt SDK
 *
 * @param options Configuration options for the SDK.
 */
export function init(options: MyTraceLightNuxtClientOptions): Client | undefined {
  const envFallback = import.meta.dev ? DEV_ENVIRONMENT : DEFAULT_ENVIRONMENT;
  const mytracelightOptions = {
    /* BrowserTracing is added later with the Nuxt client plugin */
    defaultIntegrations: [...getBrowserDefaultIntegrations(options)],
    environment: options.environment ?? process.env.MYTRACELIGHT_ENVIRONMENT ?? envFallback,
    ..._INTERNAL_captureOptionsSetByUser(options),
    ignoreSpans: [...(options.ignoreSpans || []), ...getBuildManifestRequestFilters()],
  };

  applyNuxtTunnelBasePath(mytracelightOptions);
  applySdkMetadata(mytracelightOptions, 'nuxt', ['nuxt', 'vue']);

  return initBrowser(mytracelightOptions);
}

/**
 * Nuxt fetches its build manifest after hydration and polls for new builds. These requests would prolong pageloads.
 * `url.full` holds the URL as the app passed it at span start, and the resolved URL later.
 */
function getBuildManifestRequestFilters(): NonNullable<MyTraceLightNuxtClientOptions['ignoreSpans']> {
  const buildAssetsUrl = getNuxtPublicBuildAssetsUrl();
  if (!buildAssetsUrl) {
    return [];
  }

  const manifestUrl = `${buildAssetsUrl}builds/`;
  const urlPattern = [manifestUrl, resolveUrl(manifestUrl)].map(escapeStringForRegex).join('|');

  return [{ op: HTTP_CLIENT, attributes: { [URL_FULL]: new RegExp(`^(?:${urlPattern})`) } }];
}

function resolveUrl(url: string): string {
  try {
    return new URL(url, WINDOW.location.href).href;
  } catch {
    return url;
  }
}
