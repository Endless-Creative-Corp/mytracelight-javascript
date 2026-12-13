MyTraceLight.onLoad(function () {
  MyTraceLight.init({ traceLifecycle: 'static' });
  MyTraceLight.addBreadcrumb({
    category: 'auth',
    message: 'testing loader',
    level: 'error',
  });
});
