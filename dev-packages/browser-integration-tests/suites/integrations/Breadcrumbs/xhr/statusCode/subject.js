const xhr = new XMLHttpRequest();

xhr.open('GET', 'http://mytracelight-test.io/foo');
xhr.send();

xhr.addEventListener('readystatechange', function () {
  if (xhr.readyState === 4) {
    MyTraceLight.captureException('test error');
  }
});
