import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;
window.mytracelightOpenFeatureIntegration = MyTraceLight.openFeatureIntegration();

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  sampleRate: 1.0,
  tracesSampleRate: 1.0,
  integrations: [
    window.mytracelightOpenFeatureIntegration,
    MyTraceLight.browserTracingIntegration({ instrumentNavigation: false, instrumentPageLoad: false }),
  ],
});

window.initialize = () => {
  return {
    getBooleanValue(flag, value) {
      let hook = new MyTraceLight.OpenFeatureIntegrationHook();
      hook.after(null, { flagKey: flag, value: value });
      return value;
    },
  };
};
