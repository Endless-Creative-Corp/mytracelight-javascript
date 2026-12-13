MyTraceLight.onLoad(function () {
  // this should be called _after_ window.mytracelightOnLoad
  MyTraceLight.captureException(`Test exception: ${MyTraceLight.getClient().getOptions().tracesSampleRate}`);
});
