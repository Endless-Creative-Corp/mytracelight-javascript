// import/export got a false positive, and affects most of our index barrel files
// can be removed once following issue is fixed: https://github.com/import-js/eslint-plugin-import/issues/703
/* eslint-disable import/export */
export * from '@mytracelight/browser';

export { init } from './sdk';
export {
  reactRouterTracingIntegration,
  type ReactRouterTracingIntegration,
  type ReactRouterTracingIntegrationOptions,
} from './tracingIntegration';

export { captureReactException, reactErrorHandler, Profiler, withProfiler, useProfiler } from '@mytracelight/react';

/**
 * @deprecated ErrorBoundary is deprecated, use React Router's error boundary instead.
 * See https://docs.mytracelight.my.id/platforms/javascript/guides/react-router/#report-errors-from-error-boundaries
 */
export { ErrorBoundary, withErrorBoundary } from '@mytracelight/react';

/**
 * @deprecated ErrorBoundaryProps and FallbackRender are deprecated, use React Router's error boundary instead.
 * See https://docs.mytracelight.my.id/platforms/javascript/guides/react-router/#report-errors-from-error-boundaries
 */
export type { ErrorBoundaryProps, FallbackRender } from '@mytracelight/react';

// React Router instrumentation API for use with HydratedRouter's `instrumentations` prop
export {
  createMyTraceLightClientInstrumentation,
  isClientInstrumentationApiUsed,
  isNavigateHookInvoked,
  type CreateMyTraceLightClientInstrumentationOptions,
} from './createClientInstrumentation';

export { mytracelightOnError } from './mytracelightOnError';
