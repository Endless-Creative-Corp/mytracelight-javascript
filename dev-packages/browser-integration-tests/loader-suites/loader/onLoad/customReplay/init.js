MyTraceLight.onLoad(function () {
  MyTraceLight.init({
    traceLifecycle: 'static',
    integrations: [
      // Without this syntax, this will be re-written by the test framework
      window['MyTraceLight'].replayIntegration({
        useCompression: false,
      }),
    ],

    replaysSessionSampleRate: 1,
  });
});
