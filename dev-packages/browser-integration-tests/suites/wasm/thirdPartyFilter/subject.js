// Simulate what the bundler plugin would inject to mark this JS file as first-party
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

async function runWasm() {
  function crash() {
    throw new Error('WASM triggered error');
  }

  const { instance } = await WebAssembly.instantiateStreaming(fetch('https://localhost:5887/simple.wasm'), {
    env: {
      external_func: crash,
    },
  });

  instance.exports.internal_func();
}

runWasm();
