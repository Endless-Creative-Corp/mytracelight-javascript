fetch(new Request('http://mytracelight-test.io/foo')).then(() => {
  MyTraceLight.captureException('test error');
});
