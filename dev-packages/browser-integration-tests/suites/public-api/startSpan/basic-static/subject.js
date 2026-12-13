async function run() {
  MyTraceLight.startSpan({ name: 'parent_span' }, () => {
    MyTraceLight.startSpan({ name: 'child_span' }, () => {
      // whatever a user would do here
    });

    // unfinished spans are filtered out
    MyTraceLight.startInactiveSpan({ name: 'span_4' });
  });
}

(async () => {
  await run();
})();
