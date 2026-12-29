class CustomIntegration {
  constructor() {
    this.name = 'CustomIntegration';
  }

  setupOnce() {}
}

MyTraceLight.onLoad(function () {
  MyTraceLight.init({
    traceLifecycle: 'static',
    integrations: integrations => [new CustomIntegration()].concat(integrations),
  });

  window.__mytracelightLoaded = true;
});
