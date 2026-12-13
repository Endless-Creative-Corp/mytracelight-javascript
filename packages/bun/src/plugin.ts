/**
 * MyTraceLight plugin for Bun's bundler (`bun build`).
 *
 * Usage:
 *
 * ```ts
 * import { mytracelightBunPlugin } from '@mytracelight/bun/plugin';
 * await Bun.build({
 *   entrypoints: ['./app.ts'],
 *   outdir: './dist',
 *   sourcemap: 'external',
 *   plugins: [mytracelightBunPlugin({ org: '…', project: '…', authToken: process.env.MYTRACELIGHT_AUTH_TOKEN })],
 * });
 * ```
 *
 * For `bun run` on Bun 1.4.6 or later, preload `@mytracelight/bun/import` instead.
 *
 * @module
 */
import { mytracelightBunPlugin as mytracelightBunBundlerPlugin } from '@mytracelight/bundler-plugins/bun';
import type { MyTraceLightBunPluginOptions as MyTraceLightBunPluginOptionsBase } from '@mytracelight/bundler-plugins/bun';
import type { InstrumentationConfig } from '@mytracelight/server-utils';
import { mytracelightOrchestrionPlugin } from '@mytracelight/server-utils/orchestrion/bun';

export type MyTraceLightBunPluginOptions = MyTraceLightBunPluginOptionsBase & {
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
 * Bun plugin that combines the MyTraceLight bundler plugin (source maps, release
 * injection, …) with the code transformer (build-time `diagnostics_channel`
 * instrumentation for server libraries).
 */
// oxlint-disable-next-line typescript/no-explicit-any
export function mytracelightBunPlugin(options?: MyTraceLightBunPluginOptions): any {
  const bundlerPlugin = mytracelightBunBundlerPlugin(options);
  const orchestrionPlugin: { setup: (build: unknown) => void } = mytracelightOrchestrionPlugin(options);

  return {
    name: 'mytracelight-bun',
    setup(build: Parameters<typeof bundlerPlugin.setup>[0]): void {
      bundlerPlugin.setup(build);
      orchestrionPlugin.setup(build);
    },
  };
}
