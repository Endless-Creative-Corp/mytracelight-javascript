import { warnOnIgnoredAutoInstrumentOption } from '@mytracelight/bundler-plugins/core';
import { isThenable, warnOnConflictingSourceMapOptions, warnOnRemovedBuildOptions } from '@mytracelight/core';
import { getBuildLogger } from '../buildLogger';
import type { ExportedNextConfig as NextConfig, NextConfigFunction, MyTraceLightBuildOptions } from '../types';
import { DEFAULT_SERVER_EXTERNAL_PACKAGES } from './constants';
import { getFinalConfigObject } from './getFinalConfigObject';

export { DEFAULT_SERVER_EXTERNAL_PACKAGES };

const DEPRECATED_AUTO_INSTRUMENT_OPTIONS = [
  ['autoInstrumentServerFunctions', 'serverFunctions'],
  ['autoInstrumentMiddleware', 'middleware'],
  ['autoInstrumentAppDirectory', 'appDirectory'],
] as const;

/**
 * Wraps a user's Next.js config and applies MyTraceLight build-time behavior (instrumentation + sourcemap upload).
 *
 * Supports both object and function Next.js configs.
 *
 * @param nextConfig - The user's exported Next.js config
 * @param mytracelightBuildOptions - Options to configure MyTraceLight's build-time behavior
 * @returns The wrapped Next.js config (same shape as the input)
 */
export function withMyTraceLightConfig<C>(nextConfig?: C, mytracelightBuildOptions: MyTraceLightBuildOptions = {}): C {
  const logWarning = (message: string): void => getBuildLogger(mytracelightBuildOptions.silent).warn(message);
  warnOnRemovedBuildOptions(mytracelightBuildOptions, ['unstable_mytracelightWebpackPluginOptions'], logWarning);
  warnOnRemovedBuildOptions(
    mytracelightBuildOptions.webpack,
    ['unstable_mytracelightWebpackPluginOptions'],
    logWarning,
  );
  // The bundler plugin does not get `sourcemaps.delete` or the user's `deleteSourcemapsAfterUpload`.
  warnOnConflictingSourceMapOptions(mytracelightBuildOptions.sourcemaps, logWarning);
  // TODO(v2): remove along with the deprecated options
  if (mytracelightBuildOptions.autoInstrument !== undefined) {
    for (const [deprecatedOption, target] of DEPRECATED_AUTO_INSTRUMENT_OPTIONS) {
      // oxlint-disable-next-line typescript/no-deprecated
      if (mytracelightBuildOptions.webpack?.[deprecatedOption] !== undefined) {
        warnOnIgnoredAutoInstrumentOption(`webpack.${deprecatedOption}`, `autoInstrument.${target}`, message =>
          logWarning(`[@mytracelight/nextjs] ${message}`),
        );
      }
    }
  }

  const castNextConfig = (nextConfig as NextConfig) || {};
  if (typeof castNextConfig === 'function') {
    return function (this: unknown, ...webpackConfigFunctionArgs: unknown[]): ReturnType<NextConfigFunction> {
      const maybePromiseNextConfig: ReturnType<typeof castNextConfig> = castNextConfig.apply(
        this,
        webpackConfigFunctionArgs,
      );

      if (isThenable(maybePromiseNextConfig)) {
        return maybePromiseNextConfig.then(promiseResultNextConfig => {
          return getFinalConfigObject(promiseResultNextConfig, mytracelightBuildOptions);
        });
      }

      return getFinalConfigObject(maybePromiseNextConfig, mytracelightBuildOptions);
    } as C;
  } else {
    return getFinalConfigObject(castNextConfig, mytracelightBuildOptions) as C;
  }
}
