// This segment span matches ignoreSpans — segment + child should be dropped
MyTraceLight.startSpan({ name: 'ignore-segment' }, () => {
  MyTraceLight.startSpan({ name: 'child-of-ignored-segment' }, () => {});
});

setTimeout(() => {
  // This segment span does NOT match — segment + child should be sent
  MyTraceLight.startSpan({ name: 'normal-segment' }, () => {
    MyTraceLight.startSpan({ name: 'child-span' }, () => {});
  });
}, 1000);
