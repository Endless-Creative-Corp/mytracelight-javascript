window.__sentryOnLoad = 0;

setTimeout(() => {
  MyTraceLight.onLoad(function () {
    window.__hadMyTraceLight = window.mytracelightIsLoaded();

    MyTraceLight.init({
      traceLifecycle: 'static',
      sampleRate: 0.5,
    });

    window.__sentryOnLoad++;
  });
});

window.mytracelightIsLoaded = () => {
  const __sentry = window.__MYTRACELIGHT__;

  // If there is a global __MYTRACELIGHT__ that means that in any of the callbacks init() was already invoked
  return !!(!(typeof __sentry === 'undefined') && __sentry.version && !!__sentry[__sentry.version]);
};
