import { startInactiveSpan } from '@mytracelight/core';
import { makeMyTraceLightTracer, makeTracerLayer } from '../tracer';

/**
 * Effect `Tracer` that records Effect spans as MyTraceLight spans on the server.
 *
 * Deliberately the plain `@mytracelight/core` variant, not `@mytracelight/core/browser`: the browser one guards
 * every span start with a `getClient()` lookup to lazily install `spanStreamingIntegration`, which on
 * the server is pure overhead — `ServerRuntimeClient` already installs it eagerly.
 *
 * Every parentless Effect span starts a new trace. A server process forks no propagation context on
 * its own, so without this every request, reactor and background job of the process would land in
 * one trace.
 *
 * See `./client/tracer.ts` for why the call is wrapped in an arrow.
 */
export const Tracer = makeMyTraceLightTracer(options => startInactiveSpan(options), true);

/**
 * Layer that records Effect spans as MyTraceLight spans in the server.
 */
export const layerTracer = makeTracerLayer(Tracer);
