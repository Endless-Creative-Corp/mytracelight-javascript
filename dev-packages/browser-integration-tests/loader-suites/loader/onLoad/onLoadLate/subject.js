MyTraceLight.forceLoad();

setTimeout(() => {
  MyTraceLight.onLoad(function () {
    MyTraceLight.captureException('Test exception');
  });
}, 200);
