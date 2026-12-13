import type { RouteProvider } from '@mytracelight/react';
import { createUrlRouteProvider } from '@mytracelight/react';
import { maybeParameterizeRemixRoute } from './remixRouteParameterization';

/**
 * A route provider backed by the route manifest the Vite plugin injects at build time.
 *
 * The manifest is on the global object before `MyTraceLight.init` runs, so this needs no router and no
 * tracing integration: registering it is what lets anything else in the SDK name a route.
 */
export function createRemixRouteProvider(): RouteProvider {
  return createUrlRouteProvider(url => maybeParameterizeRemixRoute(url.pathname));
}
