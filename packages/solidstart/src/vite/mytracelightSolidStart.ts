import {
  normalizeTunnelBasePath,
  type BuildTimeOptionsBase,
  resolveSourceMapsFeatures,
  stringifyForCodeInjection,
  warnOnRemovedBuildOptions,
} from '@mytracelight/core';
import { getDisabledSourcemapsOptions } from '@mytracelight/bundler-plugins/core';
import { mytracelightVitePlugin } from '@mytracelight/bundler-plugins/vite';
import { setupMyTraceLightNitroModule } from '@mytracelight/nitro';
import { mytracelightOrchestrionPlugin } from '@mytracelight/server-utils/orchestrion/vite';
import type { Plugin, UserConfig } from 'vite';
import { getNitroRuntimeFilePath, getRuntimeRelease } from './release';
import type { SourceMapState } from './sourceMaps';
import { makeAddMyTraceLightVitePluginSolidStart2, makeEnableSourceMapsVitePlugin } from './sourceMaps';

/**
 * Build-time options for the MyTraceLight SolidStart SDK on SolidStart 2.
 */
export type MyTraceLightSolidStartOptions = BuildTimeOptionsBase;

/**
 * Vite plugins for the MyTraceLight SolidStart SDK. Requires SolidStart 2.
 *
 * On SolidStart 1, use `withMyTraceLight` in `app.config.ts` instead.
 *
 * @example
 * ```typescript
 * // vite.config.ts
 * import { mytracelightSolidStart } from '@mytracelight/solidstart/vite';
 * import { solidStart } from '@solidjs/start/config';
 * import { nitro } from 'nitro/vite';
 * import { defineConfig } from 'vite';
 *
 * export default defineConfig({
 *   plugins: [
 *     solidStart(),
 *     mytracelightSolidStart({
 *       org: 'your-org',
 *       project: 'your-project',
 *     }),
 *     nitro(),
 *   ],
 * });
 * ```
 *
 * @param options - Options to configure the MyTraceLight Vite plugins
 * @returns An array of Vite plugins
 */
export function mytracelightSolidStart(options: MyTraceLightSolidStartOptions = {}): Plugin[] {
  warnOnRemovedBuildOptions(options, ['unstable_mytracelightVitePluginOptions']);

  const runtimeRelease = getRuntimeRelease(options);
  const plugins: Plugin[] = [makeMyTraceLightNitroPlugin(options, runtimeRelease), makeServerEntryPlugin()];

  // Only the Nitro and server entry plugins are dev-safe; the Nitro module handles `dev` itself.
  if (process.env.NODE_ENV === 'development') {
    return plugins;
  }

  // Injects `diagnostics_channel` publishers into instrumented deps at build time, which is what
  // lets `MyTraceLight.init()` run from a bundled Nitro plugin rather than an `--import` preload.
  plugins.push(mytracelightOrchestrionPlugin({ buildTimeInstrumentation: options.buildTimeInstrumentation }));

  if (runtimeRelease) {
    plugins.push(makeReleaseDefinePlugin(runtimeRelease));
  }

  // TODO(v2): Add the MyTraceLight plugin with `sourcemaps.disable: true` too, like with the options that replace it.
  if (resolveSourceMapsFeatures(options.sourcemaps).legacyDisable !== true) {
    const sourceMapState: SourceMapState = { sdkEnabledSourceMaps: false };

    // The bundler plugin decides on the `build.sourcemap` it finds in its own `config` hook,
    // so the plugin that sets it has to come first.
    plugins.push(
      ...makeEnableSourceMapsVitePlugin(options, sourceMapState),
      ...makeAddMyTraceLightVitePluginSolidStart2(options, sourceMapState, runtimeRelease),
    );
  } else {
    // TODO: Revisit which features the plugin should run when source maps are off. For now it only injects module
    // versions, so `modulesIntegration` reports them when `node_modules` is missing at runtime.
    plugins.push(...mytracelightVitePlugin(getDisabledSourcemapsOptions({ debug: options.debug })));
  }

  return plugins;
}

const SERVER_RUNTIME_CONDITION = 'mytracelight-solidstart-runtime';

/**
 * Resolves `@mytracelight/solidstart` in server environments to the entry without the deprecated SolidStart 1
 * `withMyTraceLight`. Its build-time imports (MyTraceLight CLI, oxc-parser) otherwise end up in the server output:
 * Nitro traces their native files, and Rolldown still emits the CLI's dynamic-import chunks after
 * tree-shaking the code that imports them.
 */
function makeServerEntryPlugin(): Plugin {
  return {
    name: 'mytracelight-solidstart-server-entry',
    configEnvironment(name, config) {
      // Vite concatenates the returned conditions onto these. If none are set yet, returning one would
      // replace Vite's defaults, so leave resolution alone.
      if (name === 'client' || config.consumer === 'client' || !config.resolve?.conditions) {
        return;
      }

      return { resolve: { conditions: [SERVER_RUNTIME_CONDITION] } };
    },
  };
}

/**
 * Defines the release for the release middleware, which runs on the server. The client environment stays without it:
 * there, it would change the content hashes of the chunks on every release.
 */
function makeReleaseDefinePlugin(release: string): Plugin {
  return {
    name: 'mytracelight-solidstart-release',
    configEnvironment(name, config) {
      if (name === 'client' || config.consumer === 'client') {
        return;
      }

      return { define: { __MYTRACELIGHT_SOLIDSTART_RELEASE__: stringifyForCodeInjection(release) } };
    },
  };
}

// Nitro's `NitroConfig` only matches `@mytracelight/nitro`'s when both resolve the same `nitro` install,
// which is not guaranteed, so the key stays opaque rather than coupling the two copies.
type ViteConfigWithNitro = UserConfig & {
  nitro?: Record<string, unknown>;
  server?: UserConfig['server'] & { baseURL?: string };
};

/**
 * Delivers everything only Nitro can reach — server source maps, runtime hooks, the
 * `sourcemapMinify` opt-out — through Vite's `nitro` key, and the app's base path to the browser SDK.
 *
 * `setupMyTraceLightNitroModule` is handed only the keys it reads, never the user's whole config, so what
 * comes back is purely MyTraceLight's additions. Vite concatenates arrays when merging a `config` return
 * value, so echoing the user's own `modules`/`plugins` back would duplicate every entry.
 *
 * `enforce: 'pre'` is load-bearing: Nitro creates its instance inside its own `config` hook, so a
 * normal-priority hook sorting after it would be read too late and silently ignored.
 */
function makeMyTraceLightNitroPlugin(
  options: MyTraceLightSolidStartOptions,
  runtimeRelease: string | undefined,
): Plugin {
  return {
    name: 'mytracelight-solidstart-nitro',
    enforce: 'pre',
    config(userConfig: ViteConfigWithNitro) {
      const userNitro = userConfig.nitro;
      // SolidStart serves the app under Vite's `base` (or `server.baseURL`), not Nitro's `baseURL`, so the browser
      // and the server both serve the managed tunnel under it.
      const tunnelBasePath = normalizeTunnelBasePath(userConfig.server?.baseURL || userConfig.base);

      return {
        define: { __MYTRACELIGHT_SOLIDSTART_TUNNEL_BASE_PATH__: stringifyForCodeInjection(tunnelBasePath) },
        nitro: {
          ...(setupMyTraceLightNitroModule(
            // `sourcemap` decides whether MyTraceLight enables its own; `tracingChannel` is left as the user set it.
            { sourcemap: userNitro?.sourcemap, tracingChannel: userNitro?.tracingChannel } as Parameters<
              typeof setupMyTraceLightNitroModule
            >[0],
            options,
          ) as Record<string, unknown>),
          // `@mytracelight/nitro` serves the tunnel under this instead of Nitro's `baseURL`.
          ...(tunnelBasePath && { runtimeConfig: { mytracelightTunnelBasePath: tunnelBasePath } }),
          // Adds the release to the pages for the browser SDK.
          ...(runtimeRelease && {
            handlers: [{ route: '/**', middleware: true, handler: getNitroRuntimeFilePath('releaseMiddleware.js') }],
          }),
        },
      } as Omit<UserConfig, 'plugins'>;
    },
  };
}
