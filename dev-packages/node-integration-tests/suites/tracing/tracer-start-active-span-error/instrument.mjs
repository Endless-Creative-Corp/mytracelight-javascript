import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  // This suite drives the raw OpenTelemetry tracer (`client.tracer.startActiveSpan`), which only
  // produces spans when MyTraceLight owns the tracer provider.
  enableOpenTelemetrySetup: true,
});
