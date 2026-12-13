import type { SpanJSON } from '@mytracelight/core';
import type { NodeOptions } from '@mytracelight/node';
import * as MyTraceLight from '@mytracelight/node';
import { loggingTransport } from '@mytracelight-internal/node-integration-tests';

// Simulates a callback that was not migrated to `withStaticSpan`. The cast stands in for the
// JavaScript users who don't get a type error here.
const unmigratedBeforeSendSpan = ((span: SpanJSON) => {
  span.description = 'thisShouldNotBeApplied';
  return span;
}) as unknown as NodeOptions['beforeSendSpan'];

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  tracesSampleRate: 1.0,
  transport: loggingTransport,
  release: '1.0.0',
  traceLifecycle: 'static',
  beforeSendSpan: unmigratedBeforeSendSpan,
});

MyTraceLight.startSpan({ name: 'test-span', op: 'test' }, () => {
  MyTraceLight.startSpan({ name: 'test-child-span', op: 'test-child' }, () => {
    // noop
  });
});

void MyTraceLight.flush();
