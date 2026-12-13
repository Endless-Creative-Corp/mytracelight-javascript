const newTraceBtn = document.getElementById('newTrace');
newTraceBtn.addEventListener('click', async () => {
  MyTraceLight.startNewTrace(() => {
    // We want to ensure the new trace is sampled, so we force the sample_rand to a value above 0.9
    MyTraceLight.getCurrentScope().setPropagationContext({
      ...MyTraceLight.getCurrentScope().getPropagationContext(),
      sampleRand: 0.85,
    });
    MyTraceLight.startSpan({ op: 'ui.interaction.click', name: 'new-trace' }, async () => {
      await fetch('http://mytracelight-test-site.example');
    });
  });
});
