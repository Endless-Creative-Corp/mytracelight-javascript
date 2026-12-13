MyTraceLight.setExtra('extra_1', {
  foo: 'bar',
  baz: {
    qux: 'quux',
  },
});

MyTraceLight.setExtra('extra_2', false);

MyTraceLight.captureMessage('multiple_extras');
