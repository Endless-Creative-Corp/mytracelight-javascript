MyTraceLight.captureMessage('no_user');

MyTraceLight.setUser({
  id: 'foo',
  ip_address: 'bar',
  other_key: 'baz',
});

MyTraceLight.captureMessage('user');

MyTraceLight.setUser(null);

MyTraceLight.captureMessage('unset_user');
