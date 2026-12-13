MyTraceLight.addBreadcrumb({
  category: 'foo',
  message: 'bar',
  level: 'baz',
});

MyTraceLight.addBreadcrumb({
  category: 'qux',
});

MyTraceLight.captureMessage('test_multi_breadcrumbs');
