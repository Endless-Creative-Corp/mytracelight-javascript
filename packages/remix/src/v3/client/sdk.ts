import type { BrowserOptions } from '@mytracelight/browser';
import { getDefaultIntegrations as getBrowserDefaultIntegrations, init as browserInit } from '@mytracelight/browser';
import { _INTERNAL_captureOptionsSetByUser, applySdkMetadata, type Client, type Integration } from '@mytracelight/core';

import { browserTracingIntegration } from './browserTracingIntegration';
import { instrumentClientRuntime } from './errors';
import { createRemixV3RouteProvider } from './routeProvider';

/**
 * Default integrations for the Remix 3 client SDK.
 *
 * Browser tracing is added here rather than left to the app, because the Navigation API variant is the
 * only one that reports anything in Remix 3. Everything else is plain `@mytracelight/browser`. Nothing from
 * `@mytracelight/react` applies: `remix/component` is its own runtime, with no React and no reconciler to hook.
 */
export function getDefaultIntegrations(options: BrowserOptions): Integration[] {
  return [...getBrowserDefaultIntegrations(options), browserTracingIntegration()];
}

/** Initialize the MyTraceLight Remix 3 SDK in the browser. */
export function init(options: BrowserOptions): Client | undefined {
  const opts = {
    // Set at `init` so the page load span can be named from it. An app with its own provider keeps it.
    routeProvider: createRemixV3RouteProvider(),
    ..._INTERNAL_captureOptionsSetByUser(options),
    defaultIntegrations: options.defaultIntegrations ?? getDefaultIntegrations(options),
  };

  applySdkMetadata(opts, 'remix', ['remix', 'browser']);

  const client = browserInit(opts);

  // Subscribed before the app calls `run()`, so an app served through an instrumented asset server
  // reports component errors without writing any MyTraceLight code itself.
  instrumentClientRuntime();

  return client;
}
