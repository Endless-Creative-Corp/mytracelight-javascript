import * as MyTraceLight from '@mytracelight/browser';
import { thirdPartyErrorFilterIntegration } from '@mytracelight/browser';
import { wasmIntegration } from '@mytracelight/wasm';

// Simulate what the bundler plugin would inject to mark JS code as first-party
var _mytracelightModuleMetadataGlobal =
  typeof window !== 'undefined'
    ? window
    : typeof global !== 'undefined'
      ? global
      : typeof self !== 'undefined'
        ? self
        : {};

_mytracelightModuleMetadataGlobal._mytracelightModuleMetadata =
  _mytracelightModuleMetadataGlobal._mytracelightModuleMetadata || {};

_mytracelightModuleMetadataGlobal._mytracelightModuleMetadata[new Error().stack] = Object.assign(
  {},
  _mytracelightModuleMetadataGlobal._mytracelightModuleMetadata[new Error().stack],
  {
    '_mytracelightBundlerPluginAppKey:wasm-test-app': true,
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
