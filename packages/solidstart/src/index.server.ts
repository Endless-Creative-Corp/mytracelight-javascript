import { withMyTraceLight as _withMyTraceLight } from './config';

export * from './server';

/**
 * @deprecated Import `withMyTraceLight` from `@mytracelight/solidstart/vite` instead.
 * This export will be removed in the next major version.
 */
export const withMyTraceLight = _withMyTraceLight;
