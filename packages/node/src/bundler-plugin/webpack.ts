import { mytracelightWebpackPlugin as mytracelightWebpackBundlerPlugin } from '@mytracelight/bundler-plugins/webpack';
import type { MyTraceLightWebpackPluginOptions as MyTraceLightWebpackPluginOptionsBase } from '@mytracelight/bundler-plugins/webpack';
import type { InstrumentationConfig } from '@mytracelight/server-utils';
import { mytracelightOrchestrionWebpackPlugin } from '@mytracelight/server-utils/orchestrion/webpack';

export type MyTraceLightWebpackPluginOptions = MyTraceLightWebpackPluginOptionsBase & {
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

type WebpackCompiler = Parameters<ReturnType<typeof mytracelightWebpackBundlerPlugin>['apply']>[0];

/**
 * webpack plugin that bundles the MyTraceLight webpack bundler plugin (source maps,
 * release injection, …) together with the code transformer
 * (build-time `diagnostics_channel` instrumentation for Node libraries).
 *
 * It is a drop-in replacement for `@mytracelight/bundler-plugins/webpack` and accepts
 * the same options.
 * @example
 * ```ts
 * // webpack.config.mjs
 * import { mytracelightWebpackPlugin } from '@mytracelight/node/webpack';
 * export default { plugins: [mytracelightWebpackPlugin({ org: '…', project: '…' })] };
 * ```
 */
export function mytracelightWebpackPlugin(options?: MyTraceLightWebpackPluginOptions): {
  apply: (compiler: WebpackCompiler) => void;
} {
  const bundlerPlugin = mytracelightWebpackBundlerPlugin(options) as { apply: (compiler: WebpackCompiler) => void };
  const orchestrionPlugin = mytracelightOrchestrionWebpackPlugin(options) as { apply: (compiler: WebpackCompiler) => void };

  return {
    apply(compiler: WebpackCompiler): void {
      bundlerPlugin.apply(compiler);
      orchestrionPlugin.apply(compiler);
    },
  };
}
