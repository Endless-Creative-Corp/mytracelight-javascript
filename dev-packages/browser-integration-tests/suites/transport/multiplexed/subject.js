setTimeout(() => {
  MyTraceLight.withScope(scope => {
    scope.setTag('to', 'a');
    MyTraceLight.captureException(new Error('Error a'));
  });
  MyTraceLight.withScope(scope => {
    scope.setTag('to', 'b');
    MyTraceLight.captureException(new Error('Error b'));
  });
}, 0);
