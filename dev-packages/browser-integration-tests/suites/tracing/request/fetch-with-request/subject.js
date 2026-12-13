const request = new Request('http://mytracelight-test-site.example/api/test/', {
  headers: { foo: '11' },
});

fetch(request, {
  headers: { bar: '22' },
});
