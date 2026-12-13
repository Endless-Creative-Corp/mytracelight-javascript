window._testBaseTimestamp = performance.timeOrigin / 1000;

MyTraceLight.onLoad(function () {
  MyTraceLight.init({
    traceLifecycle: 'static',
    integrations: [
      // Without this syntax, this will be re-written by the test framework
      window['MyTraceLight'].browserTracingIntegration(),
    ],
    tracePropagationTargets: ['http://localhost:1234'],
  });
});
