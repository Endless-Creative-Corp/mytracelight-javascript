fetch('http://mytracelight-test.io/foo').then(() => {
  MyTraceLight.captureException('test error');
});
