import { createTransport, resolvedSyncPromise } from '@mytracelight/core';

export function makeSimpleTransport() {
  return createTransport({ recordDroppedEvent: () => undefined }, () => resolvedSyncPromise({}));
}
