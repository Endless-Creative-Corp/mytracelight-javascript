MyTraceLight.startSpan({ name: 'parent-span' }, () => {
  MyTraceLight.startSpan({ name: 'keep-me' }, () => {});

  // This child matches ignoreSpans —> dropped
  MyTraceLight.startSpan({ name: 'ignore-child' }, () => {
    // dropped
    MyTraceLight.startSpan({ name: 'ignore-grandchild-1' }, () => {
      // kept
      MyTraceLight.startSpan({ name: 'great-grandchild-1' }, () => {
        // dropped
        MyTraceLight.startSpan({ name: 'ignore-great-great-grandchild-1' }, () => {
          // kept
          MyTraceLight.startSpan({ name: 'great-great-great-grandchild-1' }, () => {});
        });
      });
    });
    // Grandchild is reparented to 'parent-span' —> kept
    MyTraceLight.startSpan({ name: 'grandchild-2' }, () => {});
  });

  // both dropped
  MyTraceLight.startSpan({ name: 'name-passes-but-op-not-span-1', op: 'ignored-op' }, () => {});
  MyTraceLight.startSpan(
    // mytracelight.op attribute has precedence over top op argument
    { name: 'name-passes-but-op-not-span-2', op: 'keep', attributes: { 'mytracelight.op': 'ignored-op' } },
    () => {},
  );

  // kept
  MyTraceLight.startSpan({ name: 'another-keeper' }, () => {});
});
