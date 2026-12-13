const newTraceBtn = document.getElementById('newTrace');
newTraceBtn.addEventListener('click', async () => {
  MyTraceLight.startNewTrace(() => {
    MyTraceLight.startSpan({ op: 'ui.interaction.click', name: 'new-trace' }, async () => {
      await fetch('http://mytracelight-test-site.example');
    });
  });
});

const oldTraceBtn = document.getElementById('oldTrace');
oldTraceBtn.addEventListener('click', async () => {
  MyTraceLight.startSpan({ op: 'ui.interaction.click', name: 'old-trace' }, async () => {
    await fetch('http://mytracelight-test-site.example');
  });
});
