import { mytracelightRollupPlugin as mytracelightRollupBundlerPlugin } from '@mytracelight/bundler-plugins/rollup';
import type { MyTraceLightRollupPluginOptions as MyTraceLightRollupPluginOptionsBase } from '@mytracelight/bundler-plugins/rollup';
import type { InstrumentationConfig } from '@mytracelight/server-utils';
import { mytracelightOrchestrionPlugin } from '@mytracelight/server-utils/orchestrion/rollup';
import type { RollupPlugin } from '@mytracelight/server-utils/orchestrion/rollup';

export type MyTraceLightRollupPluginOptions = MyTraceLightRollupPluginOptionsBase & {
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
};

/**
 * Rollup plugin that bundles the MyTraceLight Rollup bundler plugin (source maps,
 * release injection, bundle size optimizations, …) together with the
 * code transformer (build-time `diagnostics_channel` instrumentation
 * for Node libraries).
 *
 * It is a drop-in replacement for `@mytracelight/bundler-plugins/rollup` and accepts
 * the same options.
 * @example
 * ```ts
 * // rollup.config.js
 * import { mytracelightRollupPlugin } from '@mytracelight/node/rollup';
 * export default { plugins: [mytracelightRollupPlugin({ org: '…', project: '…' })] };
 * ```
 */
export function mytracelightRollupPlugin(options?: MyTraceLightRollupPluginOptions): RollupPlugin[] {
  const bundlerPlugins = mytracelightRollupBundlerPlugin(options);
  return [...bundlerPlugins, mytracelightOrchestrionPlugin(options)];
}
