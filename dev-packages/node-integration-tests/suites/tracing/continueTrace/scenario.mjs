import * as MyTraceLight from '@mytracelight/node';

// The incoming trace headers are injected per-runner via `.withEnv()`. Missing env vars become
// `undefined`, which exercises the "no incoming mytracelight-trace" variant.
const mytracelightTrace = process.env.INCOMING_MYTRACELIGHT_TRACE || undefined;
const baggage = process.env.INCOMING_BAGGAGE || undefined;

MyTraceLight.continueTrace({ mytracelightTrace, baggage }, () => {
  MyTraceLight.startSpan({ name: 'continued-root-span' }, () => {
    // Read here, not in `beforeSend`: on Bun, `beforeSend` does not run in the span's async context.
    MyTraceLight.getCurrentScope().setContext('traceData', { ...MyTraceLight.getTraceData() });
    // Capture while the root span is active so the error carries its trace context.
    MyTraceLight.captureException(new Error('continued-trace-error'));
  });
});
