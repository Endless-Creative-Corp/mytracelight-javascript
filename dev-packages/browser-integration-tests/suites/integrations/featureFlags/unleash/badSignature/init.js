import * as MyTraceLight from '@mytracelight/browser';

window.UnleashClient = class {
  isEnabled(x) {
    return x;
  }
};

window.MyTraceLight = MyTraceLight;
window.mytracelightUnleashIntegration = MyTraceLight.unleashIntegration({ featureFlagClientClass: window.UnleashClient });

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  sampleRate: 1.0,
  integrations: [window.mytracelightUnleashIntegration],
  debug: true, // Required to test logging.
});
