import { feedbackIntegrationShim, replayIntegrationShim } from '@mytracelight-internal/integration-shims';

export * from './index.bundle.base';

export { logger, consoleLoggingIntegration, metrics } from '@mytracelight/core';

export {
  getActiveSpan,
  getRootSpan,
  getSpanDescendants,
  setMeasurement,
  startNewTrace,
  withActiveSpan,
  spanStreamingIntegration,
} from '@mytracelight/core';

export { startSpan, startInactiveSpan, startSpanManual } from '@mytracelight/core/browser';
export {
  browserTracingCoreIntegration,
  browserTracingIntegration,
  startBrowserTracingNavigationSpan,
  startBrowserTracingPageLoadSpan,
} from './tracing/browserTracingIntegration';
export { isBotUserAgent } from '@mytracelight/browser-utils';
export { elementTimingIntegration } from '@mytracelight/browser-utils';
export { reportPageLoaded } from './tracing/reportPageLoaded';
export { setActiveSpanInBrowser } from './tracing/setActiveSpan';

export { fetchStreamPerformanceIntegration } from './integrations/fetchStreamPerformance';
export { webVitalsIntegration } from './integrations/webVitals';
export { longTasksIntegration } from './integrations/longTasks';
export { resourcesIntegration } from './integrations/resources';
export { fetchTracingIntegration } from './integrations/fetchTracing';
export { xhrTracingIntegration } from './integrations/xhrTracing';
export { linkedTracesIntegration } from './integrations/linkedTraces';

export {
  feedbackIntegrationShim as feedbackAsyncIntegration,
  feedbackIntegrationShim as feedbackIntegration,
  replayIntegrationShim as replayIntegration,
};
