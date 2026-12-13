MyTraceLight.setUser({ id: 'qux' });
MyTraceLight.captureMessage('root_before');

MyTraceLight.withScope(scope => {
  scope.setTag('foo', false);
  MyTraceLight.captureMessage('outer_before');

  MyTraceLight.withScope(scope => {
    scope.setTag('bar', 10);
    scope.setUser(null);
    MyTraceLight.captureMessage('inner');
  });

  scope.setUser({ id: 'baz' });
  MyTraceLight.captureMessage('outer_after');
});

MyTraceLight.captureMessage('root_after');
