import type { addBreadcrumb, captureEvent, captureException, captureMessage, Scope } from '@mytracelight/core';
import type { showReportDialog } from './report-dialog';
import type { forceLoad, init, onLoad } from './sdk';

/** Queued calls are replayed once the SDK loads, so they can't return the SDK method's result. */
type Queued<Fn> = Fn extends (...args: infer Args) => unknown ? (...args: Args) => void : never;

/**
 * The subset of the MyTraceLight browser API that is safe to call on the CDN loader's
 * `window.MyTraceLight` stub before the full SDK has loaded.
 *
 * Any other SDK API needs to be wrapped in `MyTraceLight.onLoad()`. Inside the callback, the full SDK is
 * loaded, so `window.MyTraceLight` can be cast to the full SDK type.
 *
 * @example
 * ```ts
 * import type * as MyTraceLightBrowser from '@mytracelight/browser';
 * import type { LoaderMyTraceLight } from '@mytracelight/browser';
 *
 * declare global {
 *   interface Window {
 *     MyTraceLight: LoaderMyTraceLight;
 *   }
 * }
 *
 * window.MyTraceLight.captureException(new Error('Something went wrong'));
 *
 * window.MyTraceLight.onLoad(() => {
 *   const MyTraceLight = window.MyTraceLight as typeof MyTraceLightBrowser;
 *   MyTraceLight.init({ release: 'my-app@1.0.0' });
 *   MyTraceLight.addIntegration(MyTraceLight.replayIntegration());
 * });
 * ```
 */
export interface LoaderMyTraceLight {
  init: Queued<typeof init>;
  addBreadcrumb: Queued<typeof addBreadcrumb>;
  captureMessage: Queued<typeof captureMessage>;
  captureException: Queued<typeof captureException>;
  captureEvent: Queued<typeof captureEvent>;
  showReportDialog: Queued<typeof showReportDialog>;
  // Only the callback overload: there's no way to get hold of a `Scope` before the SDK has loaded.
  withScope: (callback: (scope: Scope) => void) => void;
  onLoad: typeof onLoad;
  forceLoad: typeof forceLoad;
}
