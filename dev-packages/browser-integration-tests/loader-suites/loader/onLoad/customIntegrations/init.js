class CustomIntegration {
  constructor() {
    this.name = 'CustomIntegration';
  }

  setupOnce() {}
}

MyTraceLight.onLoad(function () {
  MyTraceLight.init({
    traceLifecycle: 'static',
    integrations: [new CustomIntegration()],
  });

  window.__sentryLoaded = true;
});
