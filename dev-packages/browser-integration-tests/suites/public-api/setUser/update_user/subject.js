MyTraceLight.setUser({
  id: 'foo',
  ip_address: 'bar',
});

MyTraceLight.captureMessage('first_user');

MyTraceLight.setUser({
  id: 'baz',
});

MyTraceLight.captureMessage('second_user');
