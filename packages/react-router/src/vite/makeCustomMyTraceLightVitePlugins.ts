import { mytracelightVitePlugin } from '@mytracelight/bundler-plugins/vite';
import {
  resolveSourceMapsFeatures,
  warnOnConflictingSourceMapOptions,
  warnOnRemovedBuildOptions,
} from '@mytracelight/core';
import { type Plugin } from 'vite';
import type { MyTraceLightReactRouterBuildOptions } from './types';

/**
 * Create a custom subset of mytracelight's vite plugins
 */
export async function makeCustomMyTraceLightVitePlugins(
  options: MyTraceLightReactRouterBuildOptions,
): Promise<Plugin[]> {
  warnOnRemovedBuildOptions(options, ['unstable_mytracelightVitePluginOptions']);
  // The Vite plugin does not get the user's source map options.
  warnOnConflictingSourceMapOptions(options.sourcemaps);

  const {
    debug,
    bundleSizeOptimizations,
    applicationKey,
    authToken,
    errorHandler,
    headers,
    moduleMetadata,
    org,
    project,
    mytracelightUrl,
    silent,
    telemetry,
    reactComponentAnnotation,
    release,
  } = options;

  const mytracelightVitePlugins = mytracelightVitePlugin({
    applicationKey,
    authToken: authToken ?? process.env.MYTRACELIGHT_AUTH_TOKEN,
    bundleSizeOptimizations,
    debug: debug ?? false,
    errorHandler,
    headers,
    moduleMetadata,
    org: org ?? process.env.MYTRACELIGHT_ORG,
    project: project ?? process.env.MYTRACELIGHT_PROJECT,
    reactComponentAnnotation,
    // A release in the chunks changes their hashes on every release. `makeClientReleasePlugin` gives the server build
    // the release itself and has the server pass it to the browser SDK in the page.
    release: { ...release, inject: false },
    silent,
    telemetry: telemetry ?? true,
    // Release creation runs in the plugin's `writeBundle` even with the source map handling switched
    // off below, so the plugin needs its own URL rather than relying on the `mytracelightOnBuildEnd` CLI instance.
    url: mytracelightUrl,
    _metaOptions: {
      telemetry: {
        metaFramework: 'react-router',
      },
    },
    sourcemaps: {
      // React Router hashes the client files for Subresource Integrity before `mytracelightOnBuildEnd`
      // runs, so the debug IDs must be in the files by then. `mytracelightOnBuildEnd` uploads, and its
      // CLI inject step leaves files that already carry a debug ID unchanged.
      upload: false,
      injectDebugIds: resolveSourceMapsFeatures(options.sourcemaps).injectDebugIds,
      // `makeEnableSourceMapsPlugin` decides whether there are source maps, and `mytracelightOnBuildEnd`
      // deletes them after the upload, so the plugin must neither turn them on nor remove them.
      sdkDeleteSourceMaps: false,
      // oxlint-disable-next-line typescript/no-deprecated
      filesToDeleteAfterUpload: undefined,
    },
  }) as Plugin[];

  return mytracelightVitePlugins;
}
