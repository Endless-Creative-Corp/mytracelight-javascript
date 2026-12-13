import type { Integration } from '@mytracelight/core';
import { getTracingIntegrations } from '@mytracelight/server-utils';

export function getAutoPerformanceIntegrations(): Integration[] {
  return getTracingIntegrations();
}
