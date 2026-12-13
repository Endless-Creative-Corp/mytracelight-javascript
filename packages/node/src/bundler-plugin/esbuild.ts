import { mytracelightEsbuildPlugin as mytracelightEsbuildBundlerPlugin } from '@mytracelight/bundler-plugins/esbuild';
import type { MyTraceLightEsbuildPluginOptions as MyTraceLightEsbuildPluginOptionsBase } from '@mytracelight/bundler-plugins/esbuild';
import type { InstrumentationConfig } from '@mytracelight/server-utils';
import { mytracelightOrchestrionPlugin } from '@mytracelight/server-utils/orchestrion/esbuild';
import type { EsbuildPlugin } from '@mytracelight/server-utils/orchestrion/esbuild';

export type MyTraceLightEsbuildPluginOptions = MyTraceLightEsbuildPluginOptionsBase & {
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
 * esbuild plugin that bundles the MyTraceLight esbuild bundler plugin (source maps,
 * release injection, …) together with the code transformer
 * (build-time `diagnostics_channel` instrumentation for Node libraries).
 *
 * It is a drop-in replacement for `@mytracelight/bundler-plugins/esbuild` and accepts
 * the same options.
 * @example
 * ```ts
 * // build.mjs
 * import { mytracelightEsbuildPlugin } from '@mytracelight/node/esbuild';
 * await esbuild.build({ plugins: [mytracelightEsbuildPlugin({ org: '…', project: '…' })] });
 * ```
 */
export function mytracelightEsbuildPlugin(options?: MyTraceLightEsbuildPluginOptions): EsbuildPlugin {
  const bundlerPlugin = mytracelightEsbuildBundlerPlugin(options) as EsbuildPlugin;
  const orchestrionPlugin = mytracelightOrchestrionPlugin(options);

  return {
    name: 'mytracelight-node-esbuild',
    async setup(build): Promise<void> {
      await bundlerPlugin.setup(build);
      await orchestrionPlugin.setup(build);
    },
  };
}
