import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;
window.mytracelightOpenFeatureIntegration = MyTraceLight.openFeatureIntegration();

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  sampleRate: 1.0,
  integrations: [window.mytracelightOpenFeatureIntegration],
});

window.initialize = () => {
  return {
    getBooleanValue(flag, value) {
      let hook = new MyTraceLight.OpenFeatureIntegrationHook();
      hook.error({ flagKey: flag, defaultValue: false }, new Error('flag eval error'));
      return value;
    },
  };
};
