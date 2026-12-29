window.__mytracelightOnLoad = 0;

setTimeout(() => {
  MyTraceLight.onLoad(function () {
    window.__hadMyTraceLight = window.mytracelightIsLoaded();

    MyTraceLight.init({
      traceLifecycle: 'static',
      sampleRate: 0.5,
    });

    window.__mytracelightOnLoad++;
  });
});

window.mytracelightIsLoaded = () => {
  const __mytracelight = window.__MYTRACELIGHT__;

  // If there is a global __MYTRACELIGHT__ that means that in any of the callbacks init() was already invoked
  return !!(
    !(typeof __mytracelight === 'undefined') &&
    __mytracelight.version &&
    !!__mytracelight[__mytracelight.version]
  );
};
