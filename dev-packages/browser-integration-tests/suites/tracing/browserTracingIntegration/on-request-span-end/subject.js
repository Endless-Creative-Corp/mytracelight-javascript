fetch('http://mytracelight-test.io/fetch', {
  headers: {
    foo: 'fetch',
  },
});

const xhr = new XMLHttpRequest();

xhr.open('GET', 'http://mytracelight-test.io/xhr');
xhr.setRequestHeader('foo', 'xhr');
xhr.send();
