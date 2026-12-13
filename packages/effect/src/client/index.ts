import type { BrowserOptions } from '@mytracelight/browser';
import type * as EffectLayer from 'effect/Layer';
import { empty as emptyLayer, merge as mergeLayer, suspend as suspendLayer } from 'effect/Layer';
import { makeMyTraceLightErrorReporterLayer } from '../errorReporter';
import { init } from './sdk';

export { init } from './sdk';

/**
 * Options for the MyTraceLight Effect client layer.
 */
export type EffectClientLayerOptions = BrowserOptions;

/**
 * Creates an Effect Layer that initializes MyTraceLight for browser clients.
 *
 * On Effect v4 the layer also registers a MyTraceLight `ErrorReporter`, so failures passing through
 * `Effect.withErrorReporting`, `ErrorReporter.report` or the built-in HTTP and RPC boundaries are captured.
 *
 * To enable Effect tracing, logs, or metrics, merge the respective layers:
 * - `MyTraceLight.layerTracer` for tracing
 * - `MyTraceLight.layerLogger` for logs
 * - `MyTraceLight.layerMetrics` for metrics
 *
 * @example
 * ```typescript
 * import * as MyTraceLight from '@mytracelight/effect/client';
 * import { Layer } from 'effect';
 *
 * const MyTraceLightLayer = Layer.mergeAll(
 *   MyTraceLight.layer({
 *     dsn: '__DSN__',
 *     integrations: [MyTraceLight.browserTracingIntegration()],
 *     tracesSampleRate: 1.0,
 *   }),
 *   MyTraceLight.layerTracer,
 *   MyTraceLight.layerLogger,
 * );
 * ```
 */
export function layer(options: EffectClientLayerOptions): EffectLayer.Layer<never, never, never> {
  return mergeLayer(
    suspendLayer(() => {
      init(options);

      return emptyLayer;
    }),
    makeMyTraceLightErrorReporterLayer(),
  );
}
