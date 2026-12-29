import type { Client, Span } from '@mytracelight/core';
import {
  hasSpanStreamingEnabled,
  NAVIGATION_SPAN_NAME_FALLBACK,
  PAGELOAD_SPAN_NAME_FALLBACK,
  ROUTER_SPAN_NAME_FALLBACK,
} from '@mytracelight/core';
import { _INTERNAL_withCacheOrigin } from '@mytracelight/core/browser';
import {
  getCurrentScope,
  startBrowserTracingNavigationSpan,
  startBrowserTracingPageLoadSpan,
  startInactiveSpan,
  WINDOW,
} from '@mytracelight/svelte';
import {
  MYTRACELIGHT_SEGMENT_NAME_SOURCE,
  MYTRACELIGHT_OP,
  URL_TEMPLATE,
  MYTRACELIGHT_ORIGIN,
  MYTRACELIGHT_SVELTEKIT_NAVIGATION_FROM,
  MYTRACELIGHT_SVELTEKIT_NAVIGATION_TO,
  MYTRACELIGHT_SVELTEKIT_NAVIGATION_TYPE,
} from '@mytracelight/conventions/attributes';
import { NAVIGATION, PAGELOAD, ROUTER } from '@mytracelight/conventions/op';
import type { Navigation, Page } from '@sveltejs/kit';
// eslint-disable-next-line typescript/no-deprecated
import { navigating, page } from '$app/stores';
import type { Readable } from 'svelte/store';

/**
 * SvelteKit 2 / Svelte 4 browser tracing (`$app/stores`). Selected at build time, so it's only
 * bundled on Kit 2 (where `$app/state` may not exist).
 * @internal
 */
export function instrumentSvelteKitTracing(
  client: Client,
  options: { instrumentPageLoad?: boolean; instrumentNavigation?: boolean },
): void {
  if (options.instrumentPageLoad !== false) {
    // eslint-disable-next-line typescript/no-deprecated
    _instrumentPageload(client, page);
  }

  if (options.instrumentNavigation !== false) {
    // eslint-disable-next-line typescript/no-deprecated
    _instrumentNavigations(client, navigating);
  }
}

function _instrumentPageload(client: Client, pageStore: Readable<Page>): void {
  const initialPath = WINDOW.location?.pathname;

  const pageloadSpan = startBrowserTracingPageLoadSpan(
    client,
    _INTERNAL_withCacheOrigin(
      {
        // With span streaming, span names have to be low cardinality. The route id is only available
        // asynchronously, which updates the span name then.
        name: hasSpanStreamingEnabled(client) ? PAGELOAD_SPAN_NAME_FALLBACK : initialPath,
        attributes: {
          [MYTRACELIGHT_OP]: PAGELOAD,
          [MYTRACELIGHT_ORIGIN]: 'auto.pageload.sveltekit',
          [MYTRACELIGHT_SEGMENT_NAME_SOURCE]: 'url',
        },
      },
      'static',
    ),
  );
  if (!pageloadSpan) {
    return;
  }

  pageStore.subscribe(pageState => {
    if (!pageState) {
      return;
    }

    const routeId = pageState.route?.id;

    if (routeId) {
      pageloadSpan.updateName(routeId);
      pageloadSpan.setAttributes({ [MYTRACELIGHT_SEGMENT_NAME_SOURCE]: 'route', [URL_TEMPLATE]: routeId });
      getCurrentScope().setTransactionName(routeId);
    }
  });
}

/**
 * Use the `navigating` store to start a transaction on navigations.
 */
function _instrumentNavigations(client: Client, navigatingStore: Readable<Navigation | null>): void {
  let routingSpan: Span | undefined;

  navigatingStore.subscribe(navigation => {
    if (!navigation) {
      // `navigating` emits a 'null' value when the navigation is completed.
      // So in this case, we can finish the routing span. If the span was an idle span,
      // it will finish automatically and if it was user-created users also need to finish it.
      if (routingSpan) {
        routingSpan.end();
        routingSpan = undefined;
      }
      return;
    }

    const from = navigation.from;
    const to = navigation.to;

    // for the origin we can fall back to window.location.pathname because in this emission, it still is set to the origin path
    const rawRouteOrigin = from?.url.pathname || WINDOW.location?.pathname;

    const rawRouteDestination = to?.url.pathname;

    // We don't want to create transactions for navigations of same origin and destination.
    // We need to look at the raw URL here because parameterized routes can still differ in their raw parameters.
    if (rawRouteOrigin === rawRouteDestination) {
      return;
    }

    const parameterizedRouteOrigin = from?.route.id;
    const parameterizedRouteDestination = to?.route.id;

    if (routingSpan) {
      // If a routing span is still open from a previous navigation, we finish it.
      routingSpan.end();
    }

    const navigationInfo = {
      // oxlint-disable-next-line typescript/no-deprecated -- Preserve the existing attribute name.
      [MYTRACELIGHT_SVELTEKIT_NAVIGATION_TYPE]: navigation.type,
      // oxlint-disable-next-line typescript/no-deprecated -- Preserve the existing attribute name.
      [MYTRACELIGHT_SVELTEKIT_NAVIGATION_FROM]: parameterizedRouteOrigin || undefined,
      // oxlint-disable-next-line typescript/no-deprecated -- Preserve the existing attribute name.
      [MYTRACELIGHT_SVELTEKIT_NAVIGATION_TO]: parameterizedRouteDestination || undefined,
    };

    startBrowserTracingNavigationSpan(
      client,
      {
        // With span streaming, span names have to be low cardinality, so we can't fall back to the URL.
        name:
          parameterizedRouteDestination ||
          (hasSpanStreamingEnabled(client) ? NAVIGATION_SPAN_NAME_FALLBACK : rawRouteDestination || 'unknown'),
        attributes: {
          [MYTRACELIGHT_OP]: NAVIGATION,
          [MYTRACELIGHT_ORIGIN]: 'auto.navigation.sveltekit',
          [MYTRACELIGHT_SEGMENT_NAME_SOURCE]: parameterizedRouteDestination ? 'route' : 'url',
          ...(parameterizedRouteDestination && { [URL_TEMPLATE]: parameterizedRouteDestination }),
          ...navigationInfo,
        },
      },
      { url: to?.url.href },
    );

    routingSpan = startInactiveSpan({
      // With span streaming, span names have to be low cardinality, and this span carries no route
      // of its own, so it's the fallback.
      name: hasSpanStreamingEnabled(client) ? ROUTER_SPAN_NAME_FALLBACK : 'SvelteKit Route Change',
      attributes: {
        [MYTRACELIGHT_OP]: ROUTER,
        [MYTRACELIGHT_ORIGIN]: 'auto.ui.sveltekit',
        ...navigationInfo,
      },
      onlyIfParent: true,
    });
  });
}
