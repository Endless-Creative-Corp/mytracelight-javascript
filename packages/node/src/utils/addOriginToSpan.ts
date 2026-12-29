import { MYTRACELIGHT_ORIGIN } from '@mytracelight/conventions/attributes';
import type { Span } from '@opentelemetry/api';
import type { SpanOrigin } from '@mytracelight/core';

/** Adds an origin to an OTEL Span. */
export function addOriginToSpan(span: Span, origin: SpanOrigin): void {
  span.setAttribute(MYTRACELIGHT_ORIGIN, origin);
}
