import { getDisabledSourcemapsOptions } from '@mytracelight/bundler-plugins/core';
import { mytracelightVitePlugin } from '@mytracelight/bundler-plugins/vite';
import {
  resolveSourceMapsFeatures,
  stringifyForCodeInjection,
  warnOnConflictingSourceMapOptions,
  warnOnRemovedBuildOptions,
} from '@mytracelight/core';
import type { Plugin, UserConfig } from 'vite';
import { makeBuildInstrumentationFilePlugin } from './buildInstrumentationFile';
import type { SourceMapState } from './sourceMaps';
import { makeAddMyTraceLightVitePlugin, makeEnableSourceMapsVitePlugin } from './sourceMaps';
import type { MyTraceLightSolidStartPluginOptions } from './types';

/**
 * Various MyTraceLight vite plugins to be used for SolidStart.
 */
export const mytracelightSolidStartVite = (
  options: MyTraceLightSolidStartPluginOptions = {},
  tunnelBasePath = '',
  runtimeRelease?: string,
): Plugin[] => {
  warnOnRemovedBuildOptions(options, ['unstable_mytracelightVitePluginOptions']);
  // The MyTraceLight plugin is not added with `sourcemaps.disable: true`.
  warnOnConflictingSourceMapOptions(options.sourcemaps);

  const mytracelightPlugins: Plugin[] = [
    {
      name: 'mytracelight-solidstart-tunnel-base-path',
      // Serves the browser's managed tunnel under `server.baseURL`, like every other route of the app.
      config: () => ({
        define: { __MYTRACELIGHT_SOLIDSTART_TUNNEL_BASE_PATH__: stringifyForCodeInjection(tunnelBasePath) },
      }),
    },
  ];

  if (options.autoInjectServerMyTraceLight !== 'experimental_dynamic-import') {
    mytracelightPlugins.push(makeBuildInstrumentationFilePlugin(options, tunnelBasePath));
  }

  if (process.env.NODE_ENV !== 'development') {
    // TODO(v2): Add the MyTraceLight plugin with `sourcemaps.disable: true` too, like with the options that replace it.
    if (resolveSourceMapsFeatures(options.sourcemaps).legacyDisable !== true) {
      const sourceMapState: SourceMapState = { sdkEnabledSourceMaps: false };

      // The bundler plugin decides on the `build.sourcemap` it finds in its own `config` hook,
      // so the plugin that sets it has to come first.
      mytracelightPlugins.push(
        ...makeEnableSourceMapsVitePlugin(options, sourceMapState),
        ...makeAddMyTraceLightVitePlugin(options, sourceMapState, runtimeRelease),
      );
    } else {
      // TODO: Revisit which features the plugin should run when source maps are off. For now it only injects module
      // versions, so `modulesIntegration` reports them when `node_modules` is missing at runtime.
      mytracelightPlugins.push(...mytracelightVitePlugin(getDisabledSourcemapsOptions({ debug: options.debug })));
    }
  }

  return mytracelightPlugins;
};

/**
 * Helper to add the MyTraceLight SolidStart vite plugin to a vite config.
 */
export const addMyTraceLightPluginToVite = (
  config: UserConfig = {},
  options: MyTraceLightSolidStartPluginOptions,
  tunnelBasePath?: string,
  runtimeRelease?: string,
): UserConfig => {
  const plugins = Array.isArray(config.plugins) ? [...config.plugins] : [];
  plugins.unshift(mytracelightSolidStartVite(options, tunnelBasePath, runtimeRelease));

  return {
    ...config,
    plugins,
  };
};
