import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;

// Not using this as we want to test the getIntegrationByName() approach
// window.mytracelightFeatureFlagsIntegration = MyTraceLight.featureFlagsIntegration();

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  sampleRate: 1.0,
  integrations: [MyTraceLight.featureFlagsIntegration()],
});
