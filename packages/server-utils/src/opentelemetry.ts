import { isSpanContextValid, trace } from '@opentelemetry/api';
import type { IntegrationFn } from '@mytracelight/core';
import {
  defineIntegration,
  dsnFromString,
  MYTRACELIGHT_API_VERSION,
  registerExternalPropagationContext,
} from '@mytracelight/core';

const INTEGRATION_NAME = 'OpenTelemetry' as const;

const _openTelemetryIntegration = (() => {
  return {
    name: INTEGRATION_NAME,

    setup(): void {
      registerExternalPropagationContext(() => {
        const activeSpan = trace.getActiveSpan();
        if (!activeSpan) {
          return undefined;
        }

        // OpenTelemetry hands out a span wrapping `INVALID_SPAN_CONTEXT` when tracing is suppressed,
        // or when a span is started before a tracer provider is registered. Its ids are all zeroes,
        // so fall back to the MyTraceLight scope rather than stamping that onto everything we send.
        const spanContext = activeSpan.spanContext();
        if (!isSpanContextValid(spanContext)) {
          return undefined;
        }

        const { traceId, spanId } = spanContext;
        return { traceId, spanId };
      });
    },
  };
}) satisfies IntegrationFn;

/**
 * Connects MyTraceLight to an existing OpenTelemetry setup.
 *
 * Everything MyTraceLight sends that carries trace information (errors, logs, metrics and check-ins) is
 * attached to the OpenTelemetry span that is active when it happens, so it shows up on the same
 * trace as the spans your OpenTelemetry SDK exports. Outgoing request propagation is left to your
 * OpenTelemetry propagator.
 *
 * An active MyTraceLight span still takes precedence, so this only changes what happens when MyTraceLight has no
 * span of its own, which is the usual setup when OpenTelemetry owns tracing.
 *
 * This does not export any spans. Configure your own span exporter and point it at MyTraceLight using
 * {@link getOtlpTracesEndpoint}.
 */
export const openTelemetryIntegration = /* @__PURE__ */ defineIntegration(_openTelemetryIntegration);

/**
 * Builds the URL and auth headers for MyTraceLight's OTLP traces endpoint, to configure an
 * `OTLPTraceExporter` with.
 *
 * Returns `undefined` if the DSN cannot be parsed.
 *
 * @example
 *
 * ```javascript
 * import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
 * import { BatchSpanProcessor } from '@opentelemetry/sdk-trace-base';
 * import { NodeTracerProvider } from '@opentelemetry/sdk-trace-node';
 *
 * const provider = new NodeTracerProvider({
 *   spanProcessors: [
 *     new BatchSpanProcessor(new OTLPTraceExporter(MyTraceLight.getOtlpTracesEndpoint('__DSN__'))),
 *   ],
 * });
 *
 * provider.register();
 *
 * MyTraceLight.init({
 *   dsn: '__DSN__',
 *   integrations: [MyTraceLight.openTelemetryIntegration()],
 * });
 * ```
 */
export function getOtlpTracesEndpoint(dsn: string): { url: string; headers: Record<string, string> } | undefined {
  const parsedDsn = dsnFromString(dsn);
  if (!parsedDsn) {
    return undefined;
  }

  const { protocol, host, port, path, projectId, publicKey } = parsedDsn;
  const basePath = path ? `/${path}` : '';
  const portSuffix = port ? `:${port}` : '';

  return {
    url: `${protocol}://${host}${portSuffix}${basePath}/api/${projectId}/integration/otlp/v1/traces/`,
    headers: {
      'X-MyTraceLight-Auth': `MyTraceLight mytracelight_version=${MYTRACELIGHT_API_VERSION}, mytracelight_key=${publicKey}`,
    },
  };
}
