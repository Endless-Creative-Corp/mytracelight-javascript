import type { Client, TransactionSource } from '@mytracelight/core';
import { hasSpanStreamingEnabled, NAVIGATION_SPAN_NAME_FALLBACK, stripUrlQueryAndFragment } from '@mytracelight/core';
import { getAbsoluteUrl, startBrowserTracingNavigationSpan } from '@mytracelight/react';
import RouterImport from 'next/router';
import {
  MYTRACELIGHT_OP,
  MYTRACELIGHT_SEGMENT_NAME_SOURCE,
  URL_TEMPLATE,
  MYTRACELIGHT_ORIGIN,
} from '@mytracelight/conventions/attributes';
import { NAVIGATION } from '@mytracelight/conventions/op';
import { getNextRouteFromPathname } from './pagesRouterRoutingInstrumentation';

// next/router v10 is CJS
//
// For ESM/CJS interoperability 'reasons', depending on how this file is loaded, Router might be on the default export
const Router: typeof RouterImport = RouterImport.events
  ? RouterImport
  : (RouterImport as unknown as { default: typeof RouterImport }).default;

/**
 * Instruments the Next.js pages router for navigation.
 * Only supported for client side routing. Works for Next >= 10.
 *
 * Leverages the SingletonRouter from the `next/router` to
 * generate pageload/navigation transactions and parameterize
 * transaction names.
 */
export function pagesRouterInstrumentNavigation(client: Client): void {
  Router.events.on('routeChangeStart', (navigationTarget: string) => {
    const strippedNavigationTarget = stripUrlQueryAndFragment(navigationTarget);
    const matchedRoute = getNextRouteFromPathname(strippedNavigationTarget);

    let newLocation: string;
    let spanSource: TransactionSource;

    if (matchedRoute) {
      newLocation = matchedRoute;
      spanSource = 'route';
    } else {
      newLocation = strippedNavigationTarget;
      spanSource = 'url';
    }

    startBrowserTracingNavigationSpan(
      client,
      {
        // With span streaming, span names have to be low cardinality, so we can't fall back to the URL.
        name: spanSource === 'route' || !hasSpanStreamingEnabled(client) ? newLocation : NAVIGATION_SPAN_NAME_FALLBACK,
        attributes: {
          [MYTRACELIGHT_OP]: NAVIGATION,
          [MYTRACELIGHT_ORIGIN]: 'auto.navigation.nextjs.pages_router_instrumentation',
          [MYTRACELIGHT_SEGMENT_NAME_SOURCE]: spanSource,
          ...(spanSource === 'route' && { [URL_TEMPLATE]: newLocation }),
        },
      },
      { url: getAbsoluteUrl(navigationTarget) },
    );
  });
}
