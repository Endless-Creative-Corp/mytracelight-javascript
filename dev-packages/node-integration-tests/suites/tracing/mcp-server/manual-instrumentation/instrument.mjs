import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  release: '1.0',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  enableOpenTelemetrySetup: process.env.ENABLE_OTEL === 'true',
});

let initializeSpansStarted = 0;
MyTraceLight.getClient()?.on('spanStart', span => {
  const attributes = MyTraceLight.spanToJSON(span).attributes;
  if (attributes['mytracelight.op'] === 'mcp.server' && attributes['mcp.method.name'] === 'initialize') {
    initializeSpansStarted += 1;
    span.setAttribute('test.mcp.initialize_spans_started', initializeSpansStarted);
  }
});
