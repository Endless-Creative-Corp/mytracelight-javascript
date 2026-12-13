import { mytracelightVitePlugin as mytracelightViteBundlerPlugin } from '@mytracelight/bundler-plugins/vite';
import type { MyTraceLightVitePluginOptions as MyTraceLightVitePluginOptionsBase } from '@mytracelight/bundler-plugins/vite';
import type { InstrumentationConfig } from '@mytracelight/server-utils';
import { mytracelightOrchestrionPlugin } from '@mytracelight/server-utils/orchestrion/vite';
import type { VitePlugin } from '@mytracelight/server-utils/orchestrion/vite';
import { mytracelightNitroVitePlugins } from '@mytracelight/server-utils/nitro/vite';
import type { MyTraceLightNitroVitePluginOptions } from '@mytracelight/server-utils/nitro/vite';

export type MyTraceLightVitePluginOptions = MyTraceLightVitePluginOptionsBase & {
  /**
   * @ignore This is for internal use only when this plugin is consumed by a framework SDK
   */
  instrumentations?: InstrumentationConfig[];

  /**
   * Automatic instrumentation of server-side dependencies at build time.
   *
   * Set to `false` to turn it off.
   *
   * @default true
   */
  buildTimeInstrumentation?: boolean;

  /**
   * Options for a Nitro app (`nitro/vite`). Other apps ignore them.
   */
  nitro?: MyTraceLightNitroVitePluginOptions;
};

/**
 * Vite plugin that bundles the MyTraceLight Vite bundler plugin (source maps, release
 * injection, bundle size optimizations, …) together with the code
 * transformer (build-time `diagnostics_channel` instrumentation for Node
 * libraries).
 *
 * It is a drop-in replacement for `@mytracelight/bundler-plugins/vite` and accepts the
 * same options.
 *
 * In a Nitro app (`nitro/vite`), it also sets up MyTraceLight on the Nitro server, so the app needs no `mytracelightNitro()`
 * module in its Nitro config.
 *
 * @example
 * ```ts
 * // vite.config.ts
 * import { mytracelightVitePlugin } from '@mytracelight/node/vite';
 * export default { plugins: [mytracelightVitePlugin({ org: '…', project: '…' })] };
 * ```
 */
export function mytracelightVitePlugin(options?: MyTraceLightVitePluginOptions): VitePlugin[] {
  const bundlerPlugins = mytracelightViteBundlerPlugin(options);
  return [...bundlerPlugins, mytracelightOrchestrionPlugin(options), ...mytracelightNitroVitePlugins(options?.nitro)];
}
