MyTraceLight.setExtra('simple_extra', {
  foo: 'bar',
  baz: {
    qux: 'quux',
  },
});

MyTraceLight.captureMessage('simple_extra');
