import type { Scope } from '@mytracelight/core';

export interface CurrentScopes {
  scope: Scope;
  isolationScope: Scope;
}
