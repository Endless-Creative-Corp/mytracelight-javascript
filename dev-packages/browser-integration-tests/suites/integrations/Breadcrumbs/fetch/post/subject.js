fetch('http://mytracelight-test.io/foo', {
  method: 'POST',
  body: '{"my":"body"}',
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    Cache: 'no-cache',
  },
}).then(() => {
  MyTraceLight.captureException('test error');
});
