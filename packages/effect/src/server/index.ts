import type { NodeOptions } from '@mytracelight/node';
import type * as EffectLayer from 'effect/Layer';
import { empty as emptyLayer, merge as mergeLayer, suspend as suspendLayer } from 'effect/Layer';
import { makeMyTraceLightErrorReporterLayer } from '../errorReporter';
import { init } from './sdk';

export { init } from './sdk';

/**
 * Options for the MyTraceLight Effect server layer.
 */
export type EffectServerLayerOptions = NodeOptions;

/**
 * Creates an Effect Layer that initializes MyTraceLight for Node.js servers.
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
 * import * as MyTraceLight from '@mytracelight/effect/server';
 * import { NodeRuntime } from '@effect/platform-node';
 * import { Layer } from 'effect';
 * import { HttpLayer } from './Http.js';
 *
 * const MyTraceLightLayer = Layer.mergeAll(
 *   MyTraceLight.layer({ dsn: '__DSN__', tracesSampleRate: 1.0 }),
 *   MyTraceLight.layerTracer,
 *   MyTraceLight.layerLogger,
 *   MyTraceLight.layerMetrics,
 * );
 *
 * const MainLayer = HttpLayer.pipe(Layer.provide(MyTraceLightLayer));
 * MainLayer.pipe(Layer.launch, NodeRuntime.runMain);
 * ```
 */
export function layer(options: EffectServerLayerOptions): EffectLayer.Layer<never, never, never> {
  return mergeLayer(
    suspendLayer(() => {
      init(options);
      return emptyLayer;
    }),
    makeMyTraceLightErrorReporterLayer(),
  );
}
