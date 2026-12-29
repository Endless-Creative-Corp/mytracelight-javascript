fetch('http://mytracelight-test-site.example/api/test/', {
  headers: { 'mytracelight-trace': 'abc-123-1', baggage: 'mytracelight-trace_id=abc', traceparent: '00-abc-123-01' },
});
