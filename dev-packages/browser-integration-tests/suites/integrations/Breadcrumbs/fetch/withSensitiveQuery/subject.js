fetch('http://mytracelight-test.io/foo?token=sensitive-token-value&page=1').then(() => {
  MyTraceLight.captureException('test error');
});
