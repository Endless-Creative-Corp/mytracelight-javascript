import { consoleSandbox } from '@mytracelight/core';
import * as fs from 'fs';
import type { Nitro } from 'nitropack';
import * as path from 'path';
import type { MyTraceLightSolidStartPluginOptions } from '../vite/types';
import type { RollupConfig } from './types';
import { wrapServerEntryWithDynamicImport } from './wrapServerEntryWithDynamicImport';

// Nitro presets for hosts that only host static files
export const staticHostPresets = ['github_pages'];
// Nitro presets for hosts that use `server.mjs` as opposed to `index.mjs`
export const serverFilePresets = ['netlify'];

/**
 * Adds the built `instrument.server.js` file to the output directory.
 *
 * As MyTraceLight also imports the release injection file, this needs to be copied over manually as well.
 * TODO: The mechanism of manually copying those files could maybe be improved
 *
 * This will no-op if no `instrument.server.js` file was found in the
 * build directory.
 */
export async function addInstrumentationFileToBuild(nitro: Nitro): Promise<void> {
  nitro.hooks.hook('close', async () => {
    // Static file hosts have no server component so there's nothing to do
    if (staticHostPresets.includes(nitro.options.preset)) {
      return;
    }

    const buildDir = nitro.options.buildDir;
    const serverDir = nitro.options.output.serverDir;

    try {
      // 1. Create assets directory first (for release-injection-file)
      const assetsServerDir = path.join(serverDir, 'assets');
      if (!fs.existsSync(assetsServerDir)) {
        await fs.promises.mkdir(assetsServerDir, { recursive: true });
        consoleSandbox(() => {
          console.log(`[MyTraceLight SolidStart withMyTraceLight] Successfully created directory ${assetsServerDir}.`);
        });
      }

      // 2. Copy release injection file if available
      try {
        const ssrAssetsPath = path.resolve(buildDir, 'build', 'ssr', 'assets');
        const assetsBuildDir = await fs.promises.readdir(ssrAssetsPath);
        const releaseInjectionFile = assetsBuildDir.find(file =>
          /^_mytracelight-release-injection-file-.*\.(js|mjs)$/.test(file),
        );

        if (releaseInjectionFile) {
          const releaseSource = path.resolve(ssrAssetsPath, releaseInjectionFile);
          const releaseDestination = path.resolve(assetsServerDir, releaseInjectionFile);

          await fs.promises.copyFile(releaseSource, releaseDestination);
          consoleSandbox(() => {
            console.log(`[MyTraceLight SolidStart withMyTraceLight] Successfully created ${releaseDestination}.`);
          });
        }
      } catch (err) {
        consoleSandbox(() => {
          console.warn('[MyTraceLight SolidStart withMyTraceLight] Failed to copy release injection file.', err);
        });
      }

      // 3. Copy MyTraceLight server instrumentation file
      const instrumentSource = path.resolve(buildDir, 'build', 'ssr', 'instrument.server.js');
      const instrumentDestination = path.resolve(serverDir, 'instrument.server.mjs');

      await fs.promises.copyFile(instrumentSource, instrumentDestination);
      consoleSandbox(() => {
        console.log(`[MyTraceLight SolidStart withMyTraceLight] Successfully created ${instrumentDestination}.`);
      });
    } catch (error) {
      consoleSandbox(() => {
        console.warn('[MyTraceLight SolidStart withMyTraceLight] Failed to add instrumentation file to build.', error);
      });
    }
  });
}

/**
 * Adds an `instrument.server.mjs` import to the top of the server entry file.
 *
 * This is meant as an escape hatch and should only be used in environments where
 * it's not possible to `--import` the file instead as it comes with a limited
 * tracing experience, only collecting http traces.
 */
export async function addMyTraceLightTopImport(nitro: Nitro): Promise<void> {
  nitro.hooks.hook('close', async () => {
    const buildPreset = nitro.options.preset;
    const serverDir = nitro.options.output.serverDir;

    // Static file hosts have no server component so there's nothing to do
    if (staticHostPresets.includes(buildPreset)) {
      return;
    }

    const instrumentationFile = path.resolve(serverDir, 'instrument.server.mjs');
    const serverEntryFileName = serverFilePresets.includes(buildPreset) ? 'server.mjs' : 'index.mjs';
    const serverEntryFile = path.resolve(serverDir, serverEntryFileName);

    try {
      await fs.promises.access(instrumentationFile, fs.constants.F_OK);
    } catch (error) {
      consoleSandbox(() => {
        console.warn(
          `[MyTraceLight SolidStart withMyTraceLight] Failed to add \`${instrumentationFile}\` as top level import to \`${serverEntryFile}\`.`,
          error,
        );
      });
      return;
    }

    try {
      const content = await fs.promises.readFile(serverEntryFile, 'utf-8');
      const updatedContent = `import './instrument.server.mjs';\n${content}`;
      await fs.promises.writeFile(serverEntryFile, updatedContent);

      consoleSandbox(() => {
        console.log(
          `[MyTraceLight SolidStart withMyTraceLight] Added \`${instrumentationFile}\` as top level import to \`${serverEntryFile}\`.`,
        );
      });
    } catch (error) {
      // oxlint-disable-next-line sdk/no-unsandboxed-console -- build-time output
      console.warn(
        `[MyTraceLight SolidStart withMyTraceLight] An error occurred when trying to add \`${instrumentationFile}\` as top level import to \`${serverEntryFile}\`.`,
        error,
      );
    }
  });
}

/**
 * This function modifies the Rollup configuration to include a plugin that wraps the entry file with a dynamic import (`import()`)
 * and adds the MyTraceLight server config with the static `import` declaration.
 *
 * With this, the MyTraceLight server config can be loaded before all other modules of the application.
 * See: https://nodejs.org/api/module.html#enabling
 */
export async function addDynamicImportEntryFileWrapper({
  nitro,
  rollupConfig,
  mytracelightPluginOptions,
}: {
  nitro: Nitro;
  rollupConfig: RollupConfig;
  mytracelightPluginOptions: Omit<MyTraceLightSolidStartPluginOptions, 'experimental_entrypointWrappedFunctions'> &
    Required<Pick<MyTraceLightSolidStartPluginOptions, 'experimental_entrypointWrappedFunctions'>>;
}): Promise<void> {
  // Static file hosts have no server component so there's nothing to do
  if (staticHostPresets.includes(nitro.options.preset)) {
    return;
  }

  const srcDir = nitro.options.srcDir;
  // todo allow other instrumentation paths
  const serverInstrumentationPath = path.resolve(srcDir, 'src', 'instrument.server.ts');

  const instrumentationFileName = mytracelightPluginOptions.instrumentation
    ? path.basename(mytracelightPluginOptions.instrumentation)
    : '';

  rollupConfig.plugins.push(
    wrapServerEntryWithDynamicImport({
      serverConfigFileName: mytracelightPluginOptions.instrumentation
        ? path.join(path.dirname(instrumentationFileName), path.parse(instrumentationFileName).name)
        : 'instrument.server',
      serverEntrypointFileName: mytracelightPluginOptions.serverEntrypointFileName || nitro.options.preset,
      resolvedServerConfigPath: serverInstrumentationPath,
      entrypointWrappedFunctions: mytracelightPluginOptions.experimental_entrypointWrappedFunctions,
      debug: mytracelightPluginOptions.debug,
    }),
  );
}
