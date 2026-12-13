// import/export got a false positive, and affects most of our index barrel files
// can be removed once following issue is fixed: https://github.com/import-js/eslint-plugin-import/issues/703
/* eslint-disable import/export */
export * from '@mytracelight/node';

export { init } from './sdk';
export { wrapMyTraceLightHandleRequest } from './wrapMyTraceLightHandleRequest';
export { createMyTraceLightHandleRequest, type MyTraceLightHandleRequestOptions } from './createMyTraceLightHandleRequest';
export type { MyTraceLightWebStreamHandleRequestOptions } from './handleRequestTypes';
export { createMyTraceLightHandleError, type MyTraceLightHandleErrorOptions } from './createMyTraceLightHandleError';
export { getMetaTagTransformer } from './getMetaTagTransformer';
export { setTunnelBasePath } from './tunnelRoute';
// Prefixed because only the code `mytracelightReactRouter()` injects imports it.
export { injectClientRelease as _INTERNAL_injectClientRelease } from './clientRelease';

// React Router instrumentation API support
export {
  createMyTraceLightServerInstrumentation,
  isInstrumentationApiUsed,
  type CreateMyTraceLightServerInstrumentationOptions,
} from './createServerInstrumentation';
