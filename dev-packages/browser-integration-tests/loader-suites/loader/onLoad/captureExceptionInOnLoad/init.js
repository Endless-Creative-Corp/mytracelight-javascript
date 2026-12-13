MyTraceLight.onLoad(function () {
  // You _have_ to call MyTraceLight.init() before calling MyTraceLight.captureException() in MyTraceLight.onLoad()!
  MyTraceLight.init({ traceLifecycle: 'static' });
  MyTraceLight.captureException('Test exception');
});
