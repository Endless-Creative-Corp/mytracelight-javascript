import { type MyTraceLightVitePluginInternalOptions, mytracelightVitePlugin } from '@mytracelight/bundler-plugins/vite';
import { resolveSourceMapsFeatures } from '@mytracelight/core';
import type { Plugin, UserConfig } from 'vite';
import type { MyTraceLightSolidStartOptions } from './mytracelightSolidStart';
import type { MyTraceLightSolidStartPluginOptions } from './types';

// What the source map setting logic needs, and the two majors' option types share.
type SourceMapSettingOptions = {
  debug?: boolean;
  sourcemaps?: {
    disable?: boolean | 'disable-upload';
    upload?: boolean;
    injectDebugIds?: boolean;
    delete?: boolean;
    deleteSourcemapsAfterUpload?: boolean;
  };
};

/** Shared by the two plugins of one build. */
export type SourceMapState = {
  /** The SDK turned on hidden source maps because the user did not set `build.sourcemap`. */
  sdkEnabledSourceMaps: boolean;
};

type SourceMapsOptions = MyTraceLightSolidStartPluginOptions['sourcemaps'];

/**
 * The bundler plugin calls `sdkDeleteSourceMaps` when it decides, after `makeEnableSourceMapsVitePlugin`
 * ran. It passes the name of an environment with its own `build.sourcemap`, and `undefined` for the
 * top-level setting. The SDK only turns on the top-level maps: Nitro's environments get their
 * setting from Nitro, and `@mytracelight/nitro` handles their maps.
 *
 * With `keepWhenUploadDisabled`, maps the SDK turned on stay with `disable: 'disable-upload'`.
 * A user's own `filesToDeleteAfterUpload` replaces the SDK's deletion.
 */
function makeSourceMapDeletionOptions(
  sourcemaps: SourceMapsOptions,
  state: SourceMapState,
  { keepWhenUploadDisabled }: { keepWhenUploadDisabled: boolean },
): {
  deleteSourcemapsAfterUpload: boolean | undefined;
  sdkDeleteSourceMaps: ((environment?: string) => boolean | undefined) | undefined;
} {
  const sdkEnabledSourceMaps = (environment?: string): boolean =>
    environment === undefined && state.sdkEnabledSourceMaps;

  // TODO(v12): Remove along with `sourcemaps.disable`.
  const keepSdkEnabledSourceMaps = keepWhenUploadDisabled && !!resolveSourceMapsFeatures(sourcemaps).legacyDisable;

  return {
    // oxlint-disable-next-line typescript/no-deprecated
    deleteSourcemapsAfterUpload: sourcemaps?.deleteSourcemapsAfterUpload,
    sdkDeleteSourceMaps:
      sourcemaps?.delete === undefined
        ? environment =>
            sdkEnabledSourceMaps(environment) &&
            !keepSdkEnabledSourceMaps &&
            // oxlint-disable-next-line typescript/no-deprecated
            sourcemaps?.filesToDeleteAfterUpload === undefined
              ? true
              : undefined
        : undefined,
  };
}

/**
 * A MyTraceLight plugin for adding the @mytracelight/bundler-plugins/vite plugin to automatically upload source maps to MyTraceLight.
 *
 * @param runtimeRelease The release the server adds to the page (see `getRuntimeRelease`). When set, the release is
 * only injected into the server builds.
 */
export function makeAddMyTraceLightVitePlugin(
  options: MyTraceLightSolidStartPluginOptions,
  state: SourceMapState = { sdkEnabledSourceMaps: false },
  runtimeRelease?: string,
): Plugin[] {
  const {
    applicationKey,
    authToken,
    bundleSizeOptimizations,
    debug,
    errorHandler,
    headers,
    moduleMetadata,
    org,
    project,
    release,
    mytracelightUrl,
    silent,
    sourcemaps,
    telemetry,
  } = options;

  const pluginOptions: MyTraceLightVitePluginInternalOptions = {
    applicationKey,
    authToken: authToken ?? process.env.MYTRACELIGHT_AUTH_TOKEN,
    bundleSizeOptimizations,
    debug: debug ?? false,
    errorHandler,
    headers,
    moduleMetadata,
    org: org ?? process.env.MYTRACELIGHT_ORG,
    project: project ?? process.env.MYTRACELIGHT_PROJECT,
    release,
    silent,
    telemetry: telemetry ?? true,
    url: mytracelightUrl,
    sourcemaps: {
      ...sourcemaps,
      ...makeSourceMapDeletionOptions(sourcemaps, state, { keepWhenUploadDisabled: false }),
    },
    _metaOptions: {
      telemetry: {
        metaFramework: 'solidstart',
      },
    },
  };

  if (!runtimeRelease) {
    return mytracelightVitePlugin(pluginOptions) as Plugin[];
  }

  // Vinxi runs one Vite build per router, with the router in the config.
  const isClientBuild = (config: UserConfig): boolean =>
    (config as UserConfig & { router?: { target?: string } }).router?.target === 'browser';

  return [
    ...scopePlugins(mytracelightVitePlugin(withoutReleaseInjection(pluginOptions)), { apply: isClientBuild }),
    ...scopePlugins(mytracelightVitePlugin(pluginOptions), { apply: config => !isClientBuild(config) }),
  ];
}

/**
 * SolidStart 2 counterpart of `makeAddMyTraceLightVitePlugin`, reading the flat `BuildTimeOptionsBase`
 * fields rather than the nested `sourceMapsUploadOptions`.
 *
 * Covers the Vite-built client assets only; Nitro emits the server bundle outside Vite's output dir
 * and the MyTraceLight Nitro module uploads that.
 *
 * @param runtimeRelease The release the server adds to the page (see `getRuntimeRelease`). When set, the release is
 * only injected into the server environments.
 */
export function makeAddMyTraceLightVitePluginSolidStart2(
  options: MyTraceLightSolidStartOptions,
  state: SourceMapState = { sdkEnabledSourceMaps: false },
  runtimeRelease?: string,
): Plugin[] {
  // Everything not destructured out is field-for-field what `mytracelightVitePlugin` accepts, so it is
  // spread through — a new shared option then reaches the plugin without editing a list here.
  const {
    authToken,
    buildTimeInstrumentation: _buildTimeInstrumentation,
    debug,
    org,
    project,
    mytracelightUrl,
    sourcemaps,
    telemetry,
    ...passthroughOptions
  } = options;

  const pluginOptions: MyTraceLightVitePluginInternalOptions = {
    ...passthroughOptions,
    authToken: authToken ?? process.env.MYTRACELIGHT_AUTH_TOKEN,
    debug: debug ?? false,
    org: org ?? process.env.MYTRACELIGHT_ORG,
    project: project ?? process.env.MYTRACELIGHT_PROJECT,
    telemetry: telemetry ?? true,
    url: mytracelightUrl,
    sourcemaps: {
      ...sourcemaps,
      // `@mytracelight/nitro` keeps the server maps with `disable-upload`, so the client maps stay too.
      ...makeSourceMapDeletionOptions(sourcemaps, state, { keepWhenUploadDisabled: true }),
    },
    _metaOptions: {
      telemetry: {
        metaFramework: 'solidstart',
      },
    },
  };

  if (!runtimeRelease) {
    return mytracelightVitePlugin(pluginOptions) as Plugin[];
  }

  return [
    ...scopePlugins(mytracelightVitePlugin(withoutReleaseInjection(pluginOptions)), {
      applyToEnvironment: environment => environment.config.consumer === 'client',
    }),
    ...scopePlugins(mytracelightVitePlugin(pluginOptions), {
      applyToEnvironment: environment => environment.config.consumer !== 'client',
    }),
  ];
}

function withoutReleaseInjection(options: MyTraceLightVitePluginInternalOptions): MyTraceLightVitePluginInternalOptions {
  return { ...options, release: { ...options.release, inject: false } };
}

function scopePlugins(
  plugins: ReturnType<typeof mytracelightVitePlugin>,
  scope: Pick<Plugin, 'apply' | 'applyToEnvironment'>,
): Plugin[] {
  return plugins.map(plugin => ({ ...plugin, ...scope }) as Plugin);
}

/**
 * A MyTraceLight plugin for SolidStart to enable "hidden" source maps if they are unset. Used by both
 * SolidStart majors.
 */
export function makeEnableSourceMapsVitePlugin(
  options: SourceMapSettingOptions,
  state: SourceMapState = { sdkEnabledSourceMaps: false },
): Plugin[] {
  return [
    {
      name: 'mytracelight-solidstart-update-source-map-setting',
      apply: 'build',
      enforce: 'post',
      config(viteConfig) {
        const sourcemap = getUpdatedSourceMapSettings(viteConfig, options);
        state.sdkEnabledSourceMaps = sourcemap !== viteConfig.build?.sourcemap;

        // Return only what changed: Vite concatenates arrays when merging a `config` return value,
        // so echoing the whole config back would duplicate every array the user had.
        return sourcemap === undefined ? {} : { build: { sourcemap } };
      },
    },
  ];
}

/** There are 3 ways to set up source map generation (https://github.com/getsentry/sentry-javascript/issues/13993)
 *
 *     1. User explicitly disabled source maps
 *       - keep this setting (emit a warning that errors won't be unminified in MyTraceLight)
 *       - We won't upload anything
 *
 *     2. Users enabled source map generation (true, 'hidden', 'inline').
 *       - keep this setting (don't do anything - like deletion - besides uploading)
 *
 *     3. Users didn't set source maps generation
 *       - we enable 'hidden' source maps generation when MyTraceLight uploads the maps, or when
 *         `sourcemaps.delete: false` keeps them for a manual upload. Otherwise we leave it unset
 *       - without `sourcemaps.delete` we pass `sdkDeleteSourceMaps: true`, so the maps never
 *         reach the build output
 *
 * --> only exported for testing
 */
export function getUpdatedSourceMapSettings(
  viteConfig: UserConfig,
  mytracelightPluginOptions?: SourceMapSettingOptions,
): boolean | 'inline' | 'hidden' | undefined {
  const viteSourceMap = viteConfig?.build?.sourcemap;
  let updatedSourceMapSetting: boolean | 'inline' | 'hidden' | undefined = viteSourceMap;

  const settingKey = 'vite.build.sourcemap';
  const debug = mytracelightPluginOptions?.debug;

  if (viteSourceMap === false) {
    updatedSourceMapSetting = viteSourceMap;

    if (debug) {
      // Longer debug message with more details
      console.warn(
        `[MyTraceLight] Source map generation is currently disabled in your SolidStart configuration (\`${settingKey}: false \`). This setting is either a default setting or was explicitly set in your configuration. MyTraceLight won't override this setting. Without source maps, code snippets on the MyTraceLight Issues page will remain minified. To show unminified code, enable source maps in \`${settingKey}\` (e.g. by setting them to \`hidden\`).`,
      );
    } else {
      console.warn('[MyTraceLight] Source map generation is disabled in your SolidStart configuration.');
    }
  } else if (viteSourceMap && ['hidden', 'inline', true].includes(viteSourceMap)) {
    updatedSourceMapSetting = viteSourceMap;

    debug &&
      console.log(
        `[MyTraceLight] We discovered \`${settingKey}\` is set to \`${viteSourceMap.toString()}\`. MyTraceLight will keep this source map setting. This will un-minify the code snippet on the MyTraceLight Issue page.`,
      );
  } else {
    updatedSourceMapSetting = undefined;

    const sourcemaps = mytracelightPluginOptions?.sourcemaps;
    const { injectDebugIds, upload, legacyDisable } = resolveSourceMapsFeatures(sourcemaps);

    // Without an upload, MyTraceLight only turns source maps on when `sourcemaps.delete: false` keeps them.
    // TODO(v12): Remove the `disable-upload` case along with `sourcemaps.disable`.
    if (upload || legacyDisable === 'disable-upload' || (sourcemaps?.delete === false && injectDebugIds)) {
      updatedSourceMapSetting = 'hidden';

      const keepsSourceMaps =
        sourcemaps?.delete === false ||
        (sourcemaps?.delete === undefined && sourcemaps?.deleteSourcemapsAfterUpload === false);
      // With `disable-upload`, SolidStart 2 keeps the maps and SolidStart 1 removes them.
      const deletionMessage = keepsSourceMaps
        ? ' The source maps stay in the build output.'
        : legacyDisable === 'disable-upload'
          ? ''
          : ' MyTraceLight removes the source maps from the build output.';

      debug &&
        console.log(
          `[MyTraceLight] Enabled source map generation in the build options with \`${settingKey}: 'hidden'\`.${deletionMessage}`,
        );
    }
  }

  return updatedSourceMapSetting;
}
