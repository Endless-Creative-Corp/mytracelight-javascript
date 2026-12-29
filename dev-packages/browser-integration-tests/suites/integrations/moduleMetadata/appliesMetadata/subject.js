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
    foo: 'bar',
  },
);

setTimeout(() => {
  throw new Error('I am a module metadata Error');
}, 0);
