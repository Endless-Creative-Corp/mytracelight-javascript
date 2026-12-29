import { trace } from '@opentelemetry/api';
import * as MyTraceLight from '@mytracelight/sveltekit';
import { json } from '@sveltejs/kit';

export const GET = ({ params }) => {
  const { id } = params;

  return trace.getTracer('sveltekit-2-otlp').startActiveSpan('telemetry-handler', span => {
    const { traceId, spanId } = span.spanContext();

    MyTraceLight.logger.info(`This is a log with id ${id}`);
    MyTraceLight.metrics.count('mytracelight.test.count', 1, { attributes: { id } });
    MyTraceLight.captureException(new Error(`This is an exception with id ${id}`));

    span.end();

    return json({ traceId, spanId });
  });
};
