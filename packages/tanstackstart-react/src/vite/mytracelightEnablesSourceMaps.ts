import { hasSourceMapUploadCredentials } from '@mytracelight/bundler-plugins/core';
import { resolveSourceMapsFeatures } from '@mytracelight/core';
import type { MyTraceLightTanstackStartOptions } from './mytracelightTanstackStart';

/**
 * Whether MyTraceLight turns on source maps that the user did not set: when it can upload them, or when
 * `sourcemaps.delete: false` keeps them for a manual upload.
 */
export function mytracelightEnablesSourceMaps(options: MyTraceLightTanstackStartOptions): boolean {
  const { injectDebugIds, upload } = resolveSourceMapsFeatures(options.sourcemaps);
  return (upload && hasSourceMapUploadCredentials(options)) || (options.sourcemaps?.delete === false && injectDebugIds);
}
