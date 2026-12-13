// import/export got a false positive, and affects most of our index barrel files
// can be removed once following issue is fixed: https://github.com/import-js/eslint-plugin-import/issues/703
/* eslint-disable import/export */
import {
  instrumentBuild as instrumentRemixBuild,
  makeWrappedCreateRequestHandler,
  mytracelightHandleError,
} from '../server/instrumentServer';

export * from '@mytracelight/react';

export { captureRemixErrorBoundaryError } from '../client/errors';
export { withMyTraceLight } from '../client/performance';
export { browserTracingIntegration } from '../client';
export { ErrorBoundary } from '@mytracelight/react';
export { makeWrappedCreateRequestHandler, mytracelightHandleError };
export { generateMyTraceLightServerTimingHeader } from '../server/serverTimingTracePropagation';
export { captureRemixServerException } from '../server/errors';

/**
 * Instruments a Remix build to capture errors and performance data.
 * @param build The Remix build to instrument.
 * @returns The instrumented Remix build.
 */
export const instrumentBuild: typeof instrumentRemixBuild = build => {
  return instrumentRemixBuild(build, {
    instrumentTracing: true,
  });
};

export type {
  Breadcrumb,
  BreadcrumbHint,
  PolymorphicRequest,
  RequestEventData,
  SdkInfo,
  Event,
  EventHint,
  ErrorEvent,
  Exception,
  FeatureFlagsIntegration,
  Session,
  SeverityLevel,
  Span,
  StackFrame,
  Stacktrace,
  Thread,
  User,
  ExhaustiveDataCollection,
} from '@mytracelight/core';

export {
  addEventProcessor,
  addBreadcrumb,
  addIntegration,
  captureException,
  captureEvent,
  captureMessage,
  captureFeedback,
  close,
  createTransport,
  lastEventId,
  flush,
  getClient,
  isInitialized,
  isEnabled,
  getCurrentScope,
  getGlobalScope,
  getIsolationScope,
  setCurrentClient,
  Scope,
  SDK_VERSION,
  setContext,
  setExtra,
  setExtras,
  setTag,
  setTags,
  setAttribute,
  setAttributes,
  setUser,
  getSpanStatusFromHttpCode,
  setHttpStatus,
  withScope,
  withIsolationScope,
  captureCheckIn,
  withMonitor,
  setMeasurement,
  getActiveSpan,
  getRootSpan,
  getTraceData,
  getTraceMetaTags,
  startSpan,
  startInactiveSpan,
  startSpanManual,
  startNewTrace,
  bindScopeToEmitter,
  suppressTracing,
  withActiveSpan,
  getSpanDescendants,
  continueTrace,
  functionToStringIntegration,
  linkedErrorsIntegration,
  requestDataIntegration,
  extraErrorDataIntegration,
  dedupeIntegration,
  rewriteFramesIntegration,
  captureConsoleIntegration,
  moduleMetadataIntegration,
  supabaseIntegration,
  instrumentSupabaseClient,
  zodErrorsIntegration,
  // oxlint-disable-next-line typescript/no-deprecated
  SEMANTIC_ATTRIBUTE_MYTRACELIGHT_OP,
  // oxlint-disable-next-line typescript/no-deprecated
  SEMANTIC_ATTRIBUTE_MYTRACELIGHT_ORIGIN,
  SEMANTIC_ATTRIBUTE_MYTRACELIGHT_SAMPLE_RATE,
  spanToStaticSpanJSON,
  spanToJSON,
  spanToTraceHeader,
  spanToBaggageHeader,
  updateSpanName,
  withStaticSpan,
  // oxlint-disable-next-line typescript/no-deprecated
  withStreamedSpan,
  featureFlagsIntegration,
} from '@mytracelight/core';
export { trpcMiddleware } from '@mytracelight/core/server';
