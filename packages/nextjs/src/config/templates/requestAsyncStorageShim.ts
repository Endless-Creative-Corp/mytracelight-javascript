import type { WebFetchHeaders } from '@mytracelight/core';

export interface RequestAsyncStorage {
  getStore: () =>
    | {
        headers: WebFetchHeaders;
      }
    | undefined;
}

export const requestAsyncStorage = undefined;
export const workUnitAsyncStorage = undefined;
