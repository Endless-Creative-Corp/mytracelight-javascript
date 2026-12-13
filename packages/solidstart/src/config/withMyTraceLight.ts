import { normalizeTunnelBasePath, debug, GLOBAL_OBJ, stringifyForCodeInjection } from '@mytracelight/core';
import { INSTRUMENTED_MODULE_NAMES } from '@mytracelight/server-utils/orchestrion/config';
import {
  commonJSInteropOptions,
  mytracelightCommonJSInteropPlugin,
  mytracelightOrchestrionPlugin,
} from '@mytracelight/server-utils/orchestrion/rollup';
import type { Nitro, NitroConfig } from 'nitropack';
import { RELEASE_GLOBAL } from '../common/release';
import { TUNNEL_BASE_PATH_GLOBAL } from '../common/tunnel';
import { getNitroRuntimeFilePath, getRuntimeRelease } from '../vite/release';
import { addMyTraceLightPluginToVite } from '../vite/mytracelightSolidStartVite';
import type { MyTraceLightSolidStartPluginOptions } from '../vite/types';
import {
  addDynamicImportEntryFileWrapper,
  addInstrumentationFileToBuild,
  addMyTraceLightTopImport,
} from './addInstrumentation';
import type { RollupConfig, SolidStartInlineConfig, SolidStartInlineServerConfig } from './types';

// ioredis requires this CommonJS helper to be bundled with it. Leaving it
// external makes Nitro resolve the default export as a namespace object.
const IORedisDependencies = ['standard-as-callback'];

const defaultMyTraceLightSolidStartPluginOptions: Omit<
  MyTraceLightSolidStartPluginOptions,
  'experimental_entrypointWrappedFunctions'
> &
  Required<Pick<MyTraceLightSolidStartPluginOptions, 'experimental_entrypointWrappedFunctions'>> = {
  experimental_entrypointWrappedFunctions: ['default', 'handler', 'server'],
};

/**
 * Modifies the passed in Solid Start configuration with build-time enhancements such as
 * building the `instrument.server.ts` file into the appropriate build folder based on
 * build preset.
 *
 * @param solidStartConfig A Solid Start configuration object, as usually passed to `defineConfig` in `app.config.ts|js`
 * @param mytracelightSolidStartPluginOptions Options to configure the plugin
 * @returns The modified config to be exported and passed back into `defineConfig`
 */
export function withMyTraceLight(
  solidStartConfig: SolidStartInlineConfig = {},
  mytracelightSolidStartPluginOptions: MyTraceLightSolidStartPluginOptions,
): SolidStartInlineConfig {
  const mytracelightPluginOptions = {
    ...mytracelightSolidStartPluginOptions,
    ...defaultMyTraceLightSolidStartPluginOptions,
  };

  const server = (solidStartConfig.server || {}) as SolidStartInlineServerConfig;
  // Requests reach the tunnel with `server.baseURL` still in front, so both sides serve it under that.
  const tunnelBasePath = normalizeTunnelBasePath(
    (server as SolidStartInlineServerConfig & { baseURL?: string }).baseURL,
  );
  // vinxi's dev server runs Nitro in this process, so the tunnel plugin can read it from here in dev.
  if (tunnelBasePath) {
    (GLOBAL_OBJ as { [TUNNEL_BASE_PATH_GLOBAL]?: string })[TUNNEL_BASE_PATH_GLOBAL] = tunnelBasePath;
  }

  const runtimeRelease = getRuntimeRelease(mytracelightPluginOptions);

  const viteConfig = solidStartConfig.vite;
  const vite =
    typeof viteConfig === 'function'
      ? (...args: Parameters<typeof viteConfig>) =>
          addMyTraceLightPluginToVite(viteConfig(...args), mytracelightPluginOptions, tunnelBasePath, runtimeRelease)
      : addMyTraceLightPluginToVite(viteConfig, mytracelightPluginOptions, tunnelBasePath, runtimeRelease);

  const addBuildTimeInstrumentation = mytracelightPluginOptions.buildTimeInstrumentation !== false;

  // Use a module so we don't override preset hooks.
  const mytracelightNitroModule = (nitro: Nitro) => {
    nitro.hooks.hook('rollup:before', async (nitro, rollupConfig) => {
      // Nitro types the `rollup:before` hook's `rollupConfig.plugins` as `string[]` (plugin paths),
      // but at runtime it holds resolved plugin objects we can push onto, so narrow to our own shape.
      const mytracelightRollupConfig = rollupConfig as unknown as RollupConfig;

      if (tunnelBasePath) {
        // The built server runs in another process, so the tunnel plugin reads the base path from the bundle.
        mytracelightRollupConfig.plugins.push({
          name: 'mytracelight-solidstart-tunnel-base-path',
          banner: `globalThis.${TUNNEL_BASE_PATH_GLOBAL} = ${stringifyForCodeInjection(tunnelBasePath)};`,
        });
      }

      if (runtimeRelease) {
        // Read by the release plugin, which adds the release to the pages for the browser SDK.
        mytracelightRollupConfig.plugins.push({
          name: 'mytracelight-solidstart-release',
          banner: `globalThis.${RELEASE_GLOBAL} = ${stringifyForCodeInjection(runtimeRelease)};`,
        });
      }

      if (addBuildTimeInstrumentation) {
        mytracelightRollupConfig.plugins.push(
          mytracelightOrchestrionPlugin({ buildTimeInstrumentation: mytracelightPluginOptions.buildTimeInstrumentation }),
          mytracelightCommonJSInteropPlugin(),
        );
      }

      if (mytracelightSolidStartPluginOptions?.autoInjectServerMyTraceLight === 'experimental_dynamic-import') {
        await addDynamicImportEntryFileWrapper({
          nitro,
          rollupConfig: mytracelightRollupConfig,
          mytracelightPluginOptions,
        });

        mytracelightSolidStartPluginOptions.debug &&
          debug.log(
            'Wrapping the server entry file with a dynamic `import()`, so MyTraceLight can be preloaded before the server initializes.',
          );
      } else {
        await addInstrumentationFileToBuild(nitro);

        if (mytracelightSolidStartPluginOptions?.autoInjectServerMyTraceLight === 'top-level-import') {
          await addMyTraceLightTopImport(nitro);
        }
      }
    });
  };

  const existingModules = (server as SolidStartInlineServerConfig & { modules?: unknown[] }).modules || [];

  // An externalized dependency never passes through the orchestrion code transform, so force-inline
  // the instrumented modules. This has to be set statically on the Nitro config (not in a hook)
  // because externalization is a resolution-time decision made before Rollup normalizes `external`.
  let externals = (server as SolidStartInlineServerConfig & { externals?: { inline?: string[] } }).externals;
  let commonJS = (server as SolidStartInlineServerConfig & { commonJS?: NitroConfig['commonJS'] }).commonJS;
  if (addBuildTimeInstrumentation) {
    const existingInline = externals?.inline || [];
    externals = {
      ...externals,
      inline: [...new Set([...existingInline, ...INSTRUMENTED_MODULE_NAMES, ...IORedisDependencies])],
    };

    // The inlined drivers `require()` CommonJS dependencies that stay external. Fix the interop
    // for those requires (see `commonJSInteropOptions`). User-provided options win.
    commonJS = { ...commonJSInteropOptions(), ...commonJS };
  }

  return {
    ...solidStartConfig,
    vite,
    server: {
      ...server,
      externals,
      commonJS,
      modules: [...existingModules, mytracelightNitroModule],
      // Through `server.plugins`, since vinxi's dev server ignores plugins that Nitro modules add.
      plugins: [
        ...(server.plugins || []),
        getNitroRuntimeFilePath('tunnelPlugin.js'),
        ...(runtimeRelease ? [getNitroRuntimeFilePath('releasePlugin.js')] : []),
      ],
    },
  };
}
