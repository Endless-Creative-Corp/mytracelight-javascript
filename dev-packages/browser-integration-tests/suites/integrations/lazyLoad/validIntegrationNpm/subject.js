window._testLazyLoadIntegration = async function run() {
  const integration = await window._testMyTraceLight.lazyLoadIntegration('httpClientIntegration');

  window._testMyTraceLight.getClient()?.addIntegration(integration());

  window._integrationLoaded = true;
};
