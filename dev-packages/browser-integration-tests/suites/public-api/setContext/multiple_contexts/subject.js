MyTraceLight.setContext('context_1', {
  foo: 'bar',
  baz: {
    qux: 'quux',
  },
});

MyTraceLight.setContext('context_2', {
  1: 'foo',
  bar: false,
});

MyTraceLight.setContext('context_3', null);
MyTraceLight.setContext('context_4');
MyTraceLight.setContext('context_5', NaN);
MyTraceLight.setContext('context_6', Math.PI);

MyTraceLight.captureMessage('multiple_contexts');
