import * as MyTraceLight from '@mytracelight/browser';
import { thirdPartyErrorFilterIntegration } from '@mytracelight/browser';
import { wasmIntegration } from '@mytracelight/wasm';

// Simulate what the bundler plugin would inject to mark JS code as first-party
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
    '_sentryBundlerPluginAppKey:wasm-test-app': true,
  },
);

window.MyTraceLight = MyTraceLight;

MyTraceLight.init({
  dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
  integrations: [
    wasmIntegration({ applicationKey: 'wasm-test-app' }),
    thirdPartyErrorFilterIntegration({
      behaviour: 'apply-tag-if-contains-third-party-frames',
      filterKeys: ['wasm-test-app'],
    }),
  ],
});
