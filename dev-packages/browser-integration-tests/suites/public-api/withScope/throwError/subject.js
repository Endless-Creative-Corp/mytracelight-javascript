MyTraceLight.setTag('global', 'tag');
setTimeout(() => {
  MyTraceLight.withScope(scope => {
    scope.setTag('local', 'tag');
    throw new Error('test error');
  });
}, 10);
