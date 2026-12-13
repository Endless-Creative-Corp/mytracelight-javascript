async function run() {
  MyTraceLight.startSpan({ name: 'parent_span' }, () => {
    MyTraceLight.startSpan({ name: 'child_span', attributes: { someAttribute: '' } }, () => {
      // whatever a user would do here
    });
  });
}

(async () => {
  await run();
})();
