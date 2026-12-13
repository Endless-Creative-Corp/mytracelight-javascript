window.mytracelightOnLoad = function () {
  MyTraceLight.init({ traceLifecycle: 'static' });

  window.__sentryLoaded = true;
};
