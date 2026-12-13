window._testLazyLoadIntegration = async function run() {
  const integration = await window.MyTraceLight.lazyLoadIntegration('httpClientIntegration');

  window.MyTraceLight.getClient()?.addIntegration(integration());

  window._integrationLoaded = true;
};
