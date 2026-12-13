window._testBaseTimestamp = performance.timeOrigin / 1000;

MyTraceLight.onLoad(function () {
  MyTraceLight.init({ traceLifecycle: 'static' });
});
