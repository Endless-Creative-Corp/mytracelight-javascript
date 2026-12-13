document.getElementById('btnFragment').addEventListener('click', async () => {
  await MyTraceLight.startSpan({ name: 'rootSpan' }, () =>
    fetch('http://mytracelight-test-site.example/callback?id=1#access_token=abc123&state=xyz'),
  );
});
