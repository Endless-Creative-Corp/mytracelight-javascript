import { trace } from '@opentelemetry/api';
import { MyTraceLightTracerProvider } from '@mytracelight/opentelemetry';

/**
 * Set up a mock OTEL tracer to allow inter-op with OpenTelemetry emitted spans.
 * This is not perfect but handles easy/common use cases.
 */
export function setupOpenTelemetryTracer(): void {
  trace.setGlobalTracerProvider(new MyTraceLightTracerProvider());
}
