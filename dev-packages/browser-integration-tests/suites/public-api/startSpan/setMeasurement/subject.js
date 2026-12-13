MyTraceLight.startSpan({ name: 'some_transaction' }, () => {
  MyTraceLight.setMeasurement('metric.foo', 42, 'ms');
  MyTraceLight.setMeasurement('metric.bar', 1337, 'nanoseconds');
  MyTraceLight.setMeasurement('metric.baz', 99, 's');
  MyTraceLight.setMeasurement('metric.baz', 1, '');
});
