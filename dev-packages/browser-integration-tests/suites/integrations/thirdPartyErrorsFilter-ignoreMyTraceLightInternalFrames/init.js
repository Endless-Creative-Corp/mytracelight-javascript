import * as MyTraceLight from '@mytracelight/browser';

// This is the code the bundler plugin would inject to mark the init bundle, which holds the SDK, as a first-party module:
var _sentryModuleMetadataGlobal =
  typeof window !== 'undefined'
    ? window
    : typeof global !== 'undefined'
      ? global
      : typeof self !== 'undefined'
        ? self
        : {};

_sentryModuleMetadataGlobal._sentryModuleMetadata = _sentryModuleMetadataGlobal._sentryModuleMetadata || {};

_sentryModuleMetadataGlobal._sentryModuleMetadata[new Error().stack] = Object.assign(
  {},
  _sentryModuleMetadataGlobal._sentryModuleMetadata[new Error().stack],
  {
    '_sentryBundlerPluginAppKey:my-app': true,
  },
);

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [
    MyTraceLight.thirdPartyErrorFilterIntegration({
      behaviour: 'apply-tag-if-exclusively-contains-third-party-frames',
      filterKeys: ['my-app'],
      ignoreMyTraceLightInternalFrames: true,
    }),
  ],
});
