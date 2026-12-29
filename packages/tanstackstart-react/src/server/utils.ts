import { MYTRACELIGHT_OP, MYTRACELIGHT_ORIGIN } from '@mytracelight/conventions/attributes';
import { MIDDLEWARE } from '@mytracelight/conventions/op';
import type { StartSpanOptions } from '@mytracelight/core';

/**
 * Returns span options for TanStack Start middleware spans.
 */
export function getMiddlewareSpanOptions(name: string): StartSpanOptions {
  return {
    name,
    attributes: {
      [MYTRACELIGHT_ORIGIN]: 'auto.middleware.tanstackstart',
      [MYTRACELIGHT_OP]: MIDDLEWARE,
    },
  };
}
