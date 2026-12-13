import type { InternalOptions as MyTraceLightBuildPluginOptions } from '@mytracelight/bundler-plugins/core';
import { hasSourceMapUploadCredentials } from '@mytracelight/bundler-plugins/core';
import { resolveSourceMapsFeatures } from '@mytracelight/core';
import type { MyTraceLightBuildOptions } from './types';

type SourceMapsOptions = MyTraceLightBuildOptions['sourcemaps'];

/**
 * Whether MyTraceLight turns source maps on that the user did not set: when it can upload them, or when
 * `sourcemaps.delete: false` keeps them for a manual upload.
 *
 * @param uploadStepRuns Whether a build step runs that uploads and deletes the source maps.
 */
export function mytracelightEnablesSourceMaps(options: MyTraceLightBuildOptions, uploadStepRuns: boolean): boolean {
  const { sourcemaps } = options;
  const { injectDebugIds, upload } = resolveSourceMapsFeatures(sourcemaps);
  return (
    (uploadStepRuns && upload && hasSourceMapUploadCredentials(options)) ||
    (sourcemaps?.delete === false && injectDebugIds)
  );
}

export const SDK_DELETES_SOURCE_MAPS_MESSAGE =
  '[@mytracelight/nextjs] Source maps will be deleted after the upload to MyTraceLight. To keep them, set `sourcemaps.delete: false` in `withMyTraceLightConfig()`. To neither generate nor upload source maps, set `sourcemaps.upload: false`.';

// Every build phase that runs in this process gets the same options object.
const sdkDeletesSourceMaps = new WeakSet<MyTraceLightBuildOptions>();

/**
 * Makes the SDK delete the source maps after the upload when the user set neither `sourcemaps.delete`
 * nor `sourcemaps.deleteSourcemapsAfterUpload`.
 */
export function setSdkDeletesSourceMaps(options: MyTraceLightBuildOptions): void {
  sdkDeletesSourceMaps.add(options);
}

/**
 * Reads `sourcemaps.delete`. When it is unset, `sourcemaps.deleteSourcemapsAfterUpload` decides, and
 * then `setSdkDeletesSourceMaps`.
 */
export function getDeleteSourceMapsOption(options: MyTraceLightBuildOptions): boolean | undefined {
  const { sourcemaps } = options;
  return (
    // oxlint-disable-next-line typescript/no-deprecated
    sourcemaps?.delete ?? sourcemaps?.deleteSourcemapsAfterUpload ?? (sdkDeletesSourceMaps.has(options) || undefined)
  );
}

/**
 * The user's `filesToDeleteAfterUpload` replace the SDK's patterns. With `sourcemaps.delete: true` both apply.
 */
export function mergeFilesToDeleteAfterUpload(
  defaultFiles: string[] | undefined,
  userFiles: string | string[] | undefined,
  userFilesReplaceDeletion: boolean,
): string[] | undefined {
  if (userFiles === undefined) {
    return defaultFiles;
  }

  const userFilesArray = [userFiles].flat();
  return defaultFiles && !userFilesReplaceDeletion ? [...defaultFiles, ...userFilesArray] : userFilesArray;
}

/**
 * `disable`, `upload` and `injectDebugIds` for the bundler plugin. `disable` is only ever the user's own value.
 */
// TODO(v12): Remove `disable`.
export function getSourceMapFeatureOptions(
  userSourcemaps: SourceMapsOptions,
  skipSourcemapsUpload: boolean,
): Pick<NonNullable<MyTraceLightBuildPluginOptions['sourcemaps']>, 'disable' | 'upload' | 'injectDebugIds'> {
  // The upload runs after the compile, but Next.js computes the Subresource Integrity hashes during
  // it, so the plugin still injects the debug IDs.
  if (skipSourcemapsUpload) {
    return { upload: false, injectDebugIds: resolveSourceMapsFeatures(userSourcemaps).injectDebugIds };
  }

  // oxlint-disable-next-line typescript/no-deprecated
  const { disable, upload, injectDebugIds } = userSourcemaps ?? {};
  // oxlint-disable-next-line typescript/no-deprecated
  return { disable, upload, injectDebugIds };
}
