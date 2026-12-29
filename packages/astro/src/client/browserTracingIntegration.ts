import {
  browserTracingIntegration as originalBrowserTracingIntegration,
  startBrowserTracingPageLoadSpan,
  WINDOW,
} from '@mytracelight/browser';
import type { Client, Integration, TransactionSource } from '@mytracelight/core';
import { defineIntegration, debug, hasSpanStreamingEnabled, PAGELOAD_SPAN_NAME_FALLBACK } from '@mytracelight/core';
import { _INTERNAL_withCacheOrigin } from '@mytracelight/core/browser';
import { DEBUG_BUILD } from '../debug-build';
import {
  MYTRACELIGHT_SEGMENT_NAME_SOURCE,
  URL_TEMPLATE,
  MYTRACELIGHT_ORIGIN,
} from '@mytracelight/conventions/attributes';

/**
 * Returns the value of a meta-tag
 */
function getMetaContent(metaName: string): string | undefined {
  const optionalDocument = WINDOW.document as (typeof WINDOW)['document'] | undefined;
  const metaTag = optionalDocument?.querySelector(`meta[name=${metaName}]`);
  return metaTag?.getAttribute('content') || undefined;
}

function _browserTracingIntegration(
  options: Parameters<typeof originalBrowserTracingIntegration>[0] = {},
): Integration {
  const integration = originalBrowserTracingIntegration({ ...options, instrumentPageLoad: false });

  return {
    ...integration,
    afterAllSetup(client) {
      // Original integration afterAllSetup call
      integration.afterAllSetup?.(client);

      if (WINDOW.location) {
        if (options.instrumentPageLoad != false) {
          const { name, source } = getPageloadSpanName(client);

          startBrowserTracingPageLoadSpan(
            client,
            _INTERNAL_withCacheOrigin(
              {
                name,
                attributes: {
                  [MYTRACELIGHT_SEGMENT_NAME_SOURCE]: source,
                  [MYTRACELIGHT_ORIGIN]: 'auto.pageload.astro',
                  ...(source === 'route' && { [URL_TEMPLATE]: name }),
                },
              },
              'static',
            ),
          );
        }
      }
    },
  };
}

/**
 * A custom browser tracing integrations for Astro.
 */
export const browserTracingIntegration: typeof _browserTracingIntegration =
  defineIntegration(_browserTracingIntegration);

function getPageloadSpanName(client: Client): { name: string; source: TransactionSource } {
  try {
    const routeNameFromMetaTags = getMetaContent('mytracelight-route-name');
    if (routeNameFromMetaTags) {
      const decodedRouteName = decodeURIComponent(routeNameFromMetaTags);

      DEBUG_BUILD && debug.log(`[Tracing] Using route name from MyTraceLight HTML meta-tag: ${decodedRouteName}`);

      return {
        name: decodedRouteName,
        source: 'route',
      };
    }
  } catch {
    // fail silently if decoding or reading the meta tag fails
  }
  return {
    // With span streaming, span names have to be low cardinality, so we can't fall back to the URL.
    name: hasSpanStreamingEnabled(client) ? PAGELOAD_SPAN_NAME_FALLBACK : WINDOW.location.pathname,
    source: 'url',
  };
}
