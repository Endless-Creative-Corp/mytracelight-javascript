MyTraceLight.withScope(() => {
  MyTraceLight.startSpan({ name: 'test_span_1' }, () => undefined);
  MyTraceLight.startSpan({ name: 'test_span_2' }, () => undefined);
});
