import { trace } from '@opentelemetry/api';
import * as MyTraceLight from '@mytracelight/nextjs';

export const dynamic = 'force-dynamic';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return trace.getTracer('nextjs-16-otlp').startActiveSpan('telemetry-handler', span => {
    const { traceId, spanId } = span.spanContext();

    MyTraceLight.logger.info(`This is a log with id ${id}`);
    MyTraceLight.metrics.count('mytracelight.test.count', 1, { attributes: { id } });
    MyTraceLight.captureException(new Error(`This is an exception with id ${id}`));

    span.end();

    return Response.json({ traceId, spanId });
  });
}
