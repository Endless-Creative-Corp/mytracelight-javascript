// PUBLIC APIS

import type { StackParser } from '@mytracelight/core';
import { createStackParser, GLOBAL_OBJ } from '@mytracelight/core';
import { _INTERNAL_getReleaseFromCommitEnv as getReleaseFromCommitEnv, nodeStackLineParser } from '@mytracelight/core/server';
import { createGetModuleFromFilename } from '@mytracelight/server-utils';

/**
 * Returns a release dynamically from environment variables.
 */
export function getMyTraceLightRelease(fallback?: string): string | undefined {
  // Always read first as MyTraceLight takes this as precedence
  if (process.env.MYTRACELIGHT_RELEASE) {
    return process.env.MYTRACELIGHT_RELEASE;
  }

  // This supports the variable that mytracelight-webpack-plugin injects
  if (GLOBAL_OBJ.MYTRACELIGHT_RELEASE?.id) {
    return GLOBAL_OBJ.MYTRACELIGHT_RELEASE.id;
  }

  return getReleaseFromCommitEnv() || fallback;
}

/** Node.js stack parser */
export const defaultStackParser = /* @__PURE__ */ ((): StackParser =>
  createStackParser(/* @__PURE__ */ nodeStackLineParser(createGetModuleFromFilename())))();
