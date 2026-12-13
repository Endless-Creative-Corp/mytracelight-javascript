import * as MyTraceLight from '@mytracelight/browser';

window.MyTraceLight = MyTraceLight;
window.mytracelightLDIntegration = MyTraceLight.launchDarklyIntegration();

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  sampleRate: 1.0,
  tracesSampleRate: 1.0,
  integrations: [
    MyTraceLight.browserTracingIntegration({ instrumentNavigation: false, instrumentPageLoad: false }),
    window.mytracelightLDIntegration,
  ],
});

// Manually mocking this because LD only has mock test utils for the React SDK.
// Also, no SDK has mock utils for FlagUsedHandler's.
const MockLaunchDarkly = {
  initialize(_clientId, context, options) {
    const flagUsedHandler = options.inspectors ? options.inspectors[0].method : undefined;

    return {
      variation(key, defaultValue) {
        if (flagUsedHandler) {
          flagUsedHandler(key, { value: defaultValue }, context);
        }
        return defaultValue;
      },
    };
  },
};

window.initializeLD = () => {
  return MockLaunchDarkly.initialize(
    'example-client-id',
    { kind: 'user', key: 'example-context-key' },
    { inspectors: [MyTraceLight.buildLaunchDarklyFlagUsedHandler()] },
  );
};
