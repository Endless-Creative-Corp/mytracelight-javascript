window._testLazyLoadIntegration = async function run() {
  const integration = await window.MyTraceLight.lazyLoadIntegration('feedbackIntegration');

  window.MyTraceLight.getClient()?.addIntegration(integration());

  window._integrationLoaded = true;
};
