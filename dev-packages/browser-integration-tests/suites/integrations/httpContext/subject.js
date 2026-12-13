MyTraceLight.startSpan({ name: 'parent-span', op: 'test' }, () => {
  MyTraceLight.startSpan({ name: 'child-span', op: 'test-child' }, () => {
    // noop
  });
});

window.MyTraceLight.captureException(new Error('test error'));
