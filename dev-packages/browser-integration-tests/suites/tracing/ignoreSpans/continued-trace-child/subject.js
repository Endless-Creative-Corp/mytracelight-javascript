const fetchButton = document.getElementById('fetch');

fetchButton.addEventListener('click', async () => {
  await MyTraceLight.startSpan({ name: 'ignored-click-listener', op: 'ui.interaction.click' }, async () => {
    await fetch('http://mytracelight-test-external.io');
  });
});

fetchButton.click();
