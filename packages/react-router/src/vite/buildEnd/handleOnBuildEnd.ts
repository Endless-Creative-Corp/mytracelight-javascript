import { rm } from 'node:fs/promises';
import * as path from 'node:path';
import type { Config } from '@react-router/dev/config';
import { createMyTraceLightSDK, globFiles } from '@mytracelight/bundler-plugins/core';
import type { MyTraceLightCliOptions } from '@mytracelight/bundler-plugins/core';
import { resolveSourceMapsFeatures } from '@mytracelight/core';
import type { MyTraceLightVitePluginOptions } from '@mytracelight/bundler-plugins/vite';
import { SDK_ENABLED_SOURCE_MAPS_KEY } from '../makeEnableSourceMapsPlugin';
import type { MyTraceLightReactRouterBuildOptions } from '../types';

type BuildEndHook = NonNullable<Config['buildEnd']>;
type MyTraceLightOptionsWithHeaders = MyTraceLightCliOptions;

function getMyTraceLightConfig(viteConfig: unknown): MyTraceLightReactRouterBuildOptions {
  if (!viteConfig || typeof viteConfig !== 'object' || !('mytracelightConfig' in viteConfig)) {
    console.error('[MyTraceLight] mytracelightConfig not found - it needs to be passed to vite.config.ts');
  }

  return (viteConfig as { mytracelightConfig: MyTraceLightReactRouterBuildOptions }).mytracelightConfig;
}

/** Glob patterns need forward slashes, but React Router resolves `buildDirectory` with the platform separator. */
function toGlobPath(directory: string): string {
  return directory.split(path.sep).join('/');
}

/**
 * A build end hook that handles MyTraceLight release creation and source map uploads.
 * It creates a new MyTraceLight release if configured, uploads source maps to MyTraceLight,
 * and optionally deletes the source map files after upload.
 */
export const mytracelightOnBuildEnd: BuildEndHook = async ({ reactRouterConfig, viteConfig }) => {
  const mytracelightConfig = getMyTraceLightConfig(viteConfig);

  const {
    authToken,
    headers,
    org,
    project,
    release,
    mytracelightUrl,
    // oxlint-disable-next-line typescript/no-deprecated
    sourcemaps = { disable: false },
    debug = false,
  }: Omit<MyTraceLightReactRouterBuildOptions, 'sourcemaps'> &
    // Pick 'sourcemaps' from Vite plugin options as the types allow more (e.g. Promise values for `deleteFilesAfterUpload`)
    Pick<MyTraceLightVitePluginOptions, 'sourcemaps'> = {
    ...mytracelightConfig,
    sourcemaps: {
      ...mytracelightConfig.sourcemaps,
    },
    release: {
      ...mytracelightConfig.release,
    },
  };

  const mytracelightOptions: MyTraceLightOptionsWithHeaders = {
    token: authToken,
    org,
    url: mytracelightUrl,
    project: Array.isArray(project) ? undefined : project,
    headers,
  };

  const mytracelight = createMyTraceLightSDK(mytracelightOptions);

  if (release?.name && release.create !== false) {
    try {
      // The release API requires a project, and the one given to the SDK does not reach this call.
      await mytracelight.release.create({
        orgVersion: release.name,
        project: Array.isArray(project) ? project.join(',') : project,
      });
    } catch (error) {
      console.error('[MyTraceLight] Could not create release', error);
    }
  }

  const { injectDebugIds, upload } = resolveSourceMapsFeatures(sourcemaps);

  if (injectDebugIds && viteConfig.build.sourcemap !== false) {
    // inject debugIds
    try {
      await mytracelight.sourcemap.inject({ directory: reactRouterConfig.buildDirectory });
    } catch (error) {
      console.error('[MyTraceLight] Could not inject debug ids', error);
    }

    if (upload) {
      // upload sourcemaps
      try {
        const uploadClients = Array.isArray(project)
          ? project.map(project => createMyTraceLightSDK({ ...mytracelightOptions, project }))
          : [mytracelight];

        for (const client of uploadClients) {
          await client.sourcemap.upload({
            directory: reactRouterConfig.buildDirectory,
            release: release?.name || 'undefined',
          });
        }
      } catch (error) {
        console.error('[MyTraceLight] Could not upload sourcemaps', error);
      }
    }
  }

  const deleteOption = sourcemaps?.delete;

  // Without `sourcemaps.delete: true`, source maps are only cleaned up when MyTraceLight uploads them.
  // Deleting them after skipping the upload would leave the user with neither, breaking a manual upload.
  if (deleteOption !== true && !upload) {
    return;
  }

  // oxlint-disable-next-line typescript/no-deprecated
  const userFilesToDeleteAfterUpload = await sourcemaps?.filesToDeleteAfterUpload;
  const defaultFilesToDelete = [`${toGlobPath(reactRouterConfig.buildDirectory)}/**/*.map`];
  let updatedFilesToDeleteAfterUpload: string | string[] | undefined;

  if (deleteOption === true) {
    updatedFilesToDeleteAfterUpload = [...defaultFilesToDelete, ...[userFilesToDeleteAfterUpload ?? []].flat()];
  } else if (deleteOption === false) {
    updatedFilesToDeleteAfterUpload = userFilesToDeleteAfterUpload;
  } else if (typeof userFilesToDeleteAfterUpload !== 'undefined') {
    updatedFilesToDeleteAfterUpload = userFilesToDeleteAfterUpload;
  } else if ((viteConfig as Record<string, unknown>)[SDK_ENABLED_SOURCE_MAPS_KEY] === true) {
    updatedFilesToDeleteAfterUpload = defaultFilesToDelete;
    debug &&
      console.info(`[MyTraceLight] Deleting the generated source maps after the upload: ${defaultFilesToDelete.join(', ')}`);
  }
  if (updatedFilesToDeleteAfterUpload) {
    try {
      const filePathsToDelete = await globFiles(updatedFilesToDeleteAfterUpload);
      if (debug) {
        filePathsToDelete.forEach(filePathToDelete => {
          console.info(`Deleting asset after upload: ${filePathToDelete}`);
        });
      }
      await Promise.all(
        filePathsToDelete.map(filePathToDelete =>
          rm(filePathToDelete, { force: true }).catch((e: unknown) => {
            // This is allowed to fail - we just don't do anything
            debug && console.debug(`An error occurred while attempting to delete asset: ${filePathToDelete}`, e);
          }),
        ),
      );
    } catch (error) {
      console.error('Error deleting files after sourcemap upload:', error);
    }
  }
};
