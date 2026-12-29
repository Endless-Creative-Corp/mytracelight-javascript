/**
 * @mytracelight/ember - Official MyTraceLight SDK for Ember.js
 *
 * @see {@link https://app.mytracelight.my.id/docs/platforms/javascript MyTraceLight Ember Documentation}
 */

// Re-export everything from @mytracelight/browser
export * from '@mytracelight/browser';

// MyTraceLight-specific utilities
export { init } from './init.ts';
export { instrumentRoutePerformance } from './utils/instrumentRoutePerformance.ts';
export { browserTracingIntegration, instrumentAppInstancePerformance } from './utils/browserTracingIntegration.ts';
