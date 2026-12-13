// This segment span matches ignoreSpans via attributes — segment + child should be dropped
MyTraceLight.startSpan({ name: 'health-check', attributes: { 'http.response.status_code': 200 } }, () => {
  MyTraceLight.startSpan({ name: 'child-of-ignored' }, () => {});
});

setTimeout(() => {
  // This segment span does NOT match — segment + child should be sent
  MyTraceLight.startSpan({ name: 'normal-segment', attributes: { 'http.response.status_code': 500 } }, () => {
    MyTraceLight.startSpan({ name: 'child-span' }, () => {});
  });
}, 1000);
