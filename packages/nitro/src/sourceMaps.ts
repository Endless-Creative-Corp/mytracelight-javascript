import type { InternalOptions as BundlerPluginOptions } from '@mytracelight/bundler-plugins/core';
import { createMyTraceLightBuildPluginManager } from '@mytracelight/bundler-plugins/core';
import { resolveSourceMapsFeatures, warnOnConflictingSourceMapOptions } from '@mytracelight/core';
import type { Nitro, NitroConfig } from 'nitro/types';
import type { MyTraceLightNitroOptions } from './config';

/**
 * Registers a `compiled` hook to upload source maps after the build completes.
 */
export function setupSourceMaps(
  nitro: Nitro,
  options?: MyTraceLightNitroOptions,
  mytracelightEnabledSourcemaps?: boolean,
): void {
  // The plugin manager does not get `sourcemaps.delete`.
  warnOnConflictingSourceMapOptions(options?.sourcemaps);

  // The `compiled` hook fires on EVERY rebuild during `nitro dev` watch mode.
  // nitro.options.dev is reliably set by the time module setup runs.
  if (shouldSkipBuildHook(nitro, options)) {
    return;
  }

  nitro.hooks.hook('compiled', async (_nitro: Nitro) => {
    await handleSourceMapUpload(_nitro, options, mytracelightEnabledSourcemaps);
  });
}

/**
 * Determines if the build hook, which creates the release and uploads source maps, should be skipped.
 */
function shouldSkipBuildHook(nitro: Nitro, options?: MyTraceLightNitroOptions): boolean {
  return !!(
    nitro.options.dev ||
    nitro.options.preset === 'nitro-prerender' ||
    // TODO(v2): Run the hook with `sourcemaps.disable: true` too, like with the options that replace it.
    resolveSourceMapsFeatures(options?.sourcemaps).legacyDisable === true
  );
}

/**
 * With `sourcemap: false` or `'inline'`, the build has no `.map` files to upload or delete.
 */
function hasSourceMapFiles(nitro: Nitro): boolean {
  return nitro.options.sourcemap !== false && (nitro.options.sourcemap as unknown) !== 'inline';
}

/**
 * Handles the actual source map upload after the build completes.
 */
async function handleSourceMapUpload(
  nitro: Nitro,
  options?: MyTraceLightNitroOptions,
  mytracelightEnabledSourcemaps?: boolean,
): Promise<void> {
  const outputDir = nitro.options.output.serverDir;
  const pluginOptions = getPluginOptions(options, mytracelightEnabledSourcemaps, outputDir);

  const mytracelightBuildPluginManager = createMyTraceLightBuildPluginManager(pluginOptions, {
    buildTool: 'nitro',
    loggerPrefix: '[@mytracelight/nitro]',
  });

  await mytracelightBuildPluginManager.telemetry.emitBundlerPluginExecutionSignal();
  await mytracelightBuildPluginManager.createRelease();

  if (!hasSourceMapFiles(nitro)) {
    return;
  }

  await mytracelightBuildPluginManager.injectDebugIds([outputDir]);

  const { upload } = resolveSourceMapsFeatures(options?.sourcemaps);

  if (upload) {
    await mytracelightBuildPluginManager.uploadSourcemaps([outputDir], {
      // We don't prepare the artifacts because we injected debug IDs manually before
      prepareArtifacts: false,
    });
  }

  // Without an upload the user uploads the source maps by hand, so they stay unless `sourcemaps.delete` is `true`.
  if (upload || options?.sourcemaps?.delete === true) {
    await mytracelightBuildPluginManager.deleteArtifacts();
  }
}

/**
 * Normalizes the beginning of a path from e.g. ../../../ to ./
 */
function normalizePath(path: string): string {
  return path.replace(/^(\.\.\/)+/, './');
}

/**
 * Removes a trailing slash from a path so glob patterns can be appended cleanly.
 */
function removeTrailingSlash(path: string): string {
  return path.replace(/\/$/, '');
}

/**
 * Builds the plugin options for `createMyTraceLightBuildPluginManager` from the MyTraceLight Nitro options.
 *
 * Only exported for testing purposes.
 */
// oxlint-disable-next-line complexity
export function getPluginOptions(
  options?: MyTraceLightNitroOptions,
  mytracelightEnabledSourcemaps?: boolean,
  outputDir?: string,
): BundlerPluginOptions {
  const deleteOption = options?.sourcemaps?.delete;
  // oxlint-disable-next-line typescript/no-deprecated
  const userFilesToDelete = options?.sourcemaps?.filesToDeleteAfterUpload;
  // `sourcemaps.delete` replaces the rule that only the source maps MyTraceLight enabled are deleted.
  const defaultFilesToDelete =
    (deleteOption ?? mytracelightEnabledSourcemaps) && outputDir
      ? [`${removeTrailingSlash(outputDir)}/**/*.map`]
      : undefined;
  // The user's files replace the default. With `sourcemaps.delete: true` both apply.
  const filesToDeleteAfterUpload =
    deleteOption === true && defaultFilesToDelete
      ? [...defaultFilesToDelete, ...[userFilesToDelete ?? []].flat()]
      : (userFilesToDelete ?? defaultFilesToDelete);

  if (options?.debug && defaultFilesToDelete && userFilesToDelete === undefined) {
    // oxlint-disable-next-line sdk/no-unsandboxed-console -- build-time output
    console.log(
      `[@mytracelight/nitro] Deleting the generated source maps after the upload: ${defaultFilesToDelete.join(', ')}`,
    );
  }

  return {
    org: options?.org ?? process.env.MYTRACELIGHT_ORG,
    project: options?.project ?? process.env.MYTRACELIGHT_PROJECT,
    authToken: options?.authToken ?? process.env.MYTRACELIGHT_AUTH_TOKEN,
    url: options?.mytracelightUrl ?? process.env.MYTRACELIGHT_URL,
    headers: options?.headers,
    telemetry: options?.telemetry ?? true,
    debug: options?.debug ?? false,
    silent: options?.silent ?? false,
    errorHandler: options?.errorHandler,
    sourcemaps: {
      // oxlint-disable-next-line typescript/no-deprecated
      disable: options?.sourcemaps?.disable,
      upload: options?.sourcemaps?.upload,
      injectDebugIds: options?.sourcemaps?.injectDebugIds,
      assets: options?.sourcemaps?.assets,
      ignore: options?.sourcemaps?.ignore,
      sdkFilesToDeleteAfterUpload: filesToDeleteAfterUpload,
      rewriteSources: options?.sourcemaps?.rewriteSources ?? ((source: string) => normalizePath(source)),
    },
    release: options?.release,
    bundleSizeOptimizations: options?.bundleSizeOptimizations,
    _metaOptions: {
      telemetry: {
        metaFramework: 'nitro',
      },
    },
  };
}

/*  Source map configuration rules:
    1. User explicitly disabled source maps (sourcemap: false)
      - Keep their setting, emit a warning that errors won't be unminified in MyTraceLight
      - We will not upload anything
    2. User enabled source map generation (true)
      - Keep their setting (don't modify besides uploading)
    3. User did not set source maps (undefined)
      - We enable source maps when MyTraceLight uploads them, or when `sourcemaps.delete: false` keeps them for a manual
        upload. Otherwise we leave the setting unset
      - Delete the .map files after the upload
*/
export function configureSourcemapSettings(
  config: NitroConfig,
  moduleOptions?: MyTraceLightNitroOptions,
): { mytracelightEnabledSourcemaps: boolean } {
  const { injectDebugIds, upload, legacyDisable } = resolveSourceMapsFeatures(moduleOptions?.sourcemaps);
  if (legacyDisable === true) {
    return { mytracelightEnabledSourcemaps: false };
  }

  // TODO(v2): Remove the `disable-upload` case along with `sourcemaps.disable`.
  const usesSourceMaps = upload || legacyDisable === 'disable-upload';
  // Without an upload, MyTraceLight only turns source maps on when `sourcemaps.delete: false` keeps them.
  const mytracelightEnablesSourceMaps =
    usesSourceMaps || (moduleOptions?.sourcemaps?.delete === false && injectDebugIds);

  // Nitro types `sourcemap` as `boolean`, but it forwards the value to Vite which also accepts `'hidden'` and `'inline'`.
  const userSourcemap = (config as { sourcemap?: boolean | 'hidden' | 'inline' }).sourcemap;

  if (userSourcemap === false) {
    usesSourceMaps &&
      // oxlint-disable-next-line sdk/no-unsandboxed-console -- build-time output
      console.warn(
        '[@mytracelight/nitro] You have explicitly disabled source maps (`sourcemap: false`). MyTraceLight will not upload source maps, and errors will not be unminified. To let MyTraceLight handle source maps, remove the `sourcemap` option from your Nitro config, or set `sourcemaps: { upload: false }` in your MyTraceLight options to silence this warning.',
      );
    return { mytracelightEnabledSourcemaps: false };
  }

  if (userSourcemap === 'inline') {
    usesSourceMaps &&
      // oxlint-disable-next-line sdk/no-unsandboxed-console -- build-time output
      console.warn(
        '[@mytracelight/nitro] You have set `sourcemap: "inline"`. Inline source maps are embedded in the output bundle, so there are no `.map` files to upload. MyTraceLight will not upload source maps. Set `sourcemap: "hidden"` (or leave it unset) to let MyTraceLight upload source maps and un-minify errors.',
      );
    return { mytracelightEnabledSourcemaps: false };
  }

  let mytracelightEnabledSourcemaps = false;
  if (userSourcemap === true || userSourcemap === 'hidden') {
    if (moduleOptions?.debug) {
      // oxlint-disable-next-line sdk/no-unsandboxed-console -- build-time output
      console.log(
        `[@mytracelight/nitro] Source maps are already enabled (\`sourcemap: ${JSON.stringify(userSourcemap)}\`). MyTraceLight will upload them for error unminification.`,
      );
    }
  } else if (mytracelightEnablesSourceMaps) {
    // User did not explicitly set sourcemap, enable hidden source maps for MyTraceLight.
    // `'hidden'` emits .map files without adding a `//# sourceMappingURL=` comment to the output, avoiding public exposure.
    (config as { sourcemap?: unknown }).sourcemap = 'hidden';
    mytracelightEnabledSourcemaps = true;
    if (moduleOptions?.debug) {
      // oxlint-disable-next-line sdk/no-unsandboxed-console -- build-time output
      console.log(
        '[@mytracelight/nitro] Enabled hidden source map generation for MyTraceLight. Source map files will be deleted after upload.',
      );
    }
  }

  // Nitro v3 has a `sourcemapMinify` plugin that destructively deletes `sourcesContent`,
  // `x_google_ignoreList`, and clears `mappings` for any chunk containing `node_modules`.
  // This makes sourcemaps unusable for MyTraceLight.
  config.experimental = config.experimental || {};
  config.experimental.sourcemapMinify = false;

  return { mytracelightEnabledSourcemaps };
}
