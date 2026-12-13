import { diag, DiagLogLevel, propagation, trace } from '@opentelemetry/api';
import { debug, getClient } from '@mytracelight/core';
import { DEBUG_BUILD } from '../../src/debug-build';
import { MyTraceLightPropagator } from '../../src/propagator';
import { registerPrepareSpanScope } from '../../src/prepareSpanScope';
import type { TestClient } from './TestClient';
import { MyTraceLightTracerProvider } from '../../src/tracerProvider';

/**
 * Initialize OpenTelemetry for Node.
 */
export function initOtel(): void {
  const client = getClient<TestClient>();

  if (!client) {
    DEBUG_BUILD &&
      debug.warn(
        'No client available, skipping OpenTelemetry setup. This probably means that `MyTraceLight.init()` was not called before `initOtel()`.',
      );
    return;
  }

  registerPrepareSpanScope(client);

  if (client.getOptions().debug) {
    // Disable diag, to ensure this works even if called multiple times
    diag.disable();
    diag.setLogger(
      {
        error: debug.error,
        warn: debug.warn,
        info: debug.log,
        debug: debug.log,
        verbose: debug.log,
      },
      DiagLogLevel.DEBUG,
    );
  }

  const provider = new MyTraceLightTracerProvider();

  trace.setGlobalTracerProvider(provider);
  propagation.setGlobalPropagator(new MyTraceLightPropagator());
}
