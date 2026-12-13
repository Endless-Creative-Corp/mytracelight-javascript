import type {
  BuildContext,
  EntryPropertyFunction,
  ExportedNextConfig,
  NextConfigObject,
  MyTraceLightBuildOptions,
  WebpackConfigObject,
  WebpackConfigObjectWithModuleRules,
} from '../../src/config/types';
import { constructWebpackConfigFunction } from '../../src/config/webpack';
import { withMyTraceLightConfig } from '../../src/config/withMyTraceLightConfig';
import { defaultRuntimePhase, defaultsObject } from './fixtures';

/**
 * Derive the final values of all next config options, by first applying `withMyTraceLightConfig` and then, if it returns a
 *  function, running that function.
 *
 * @param exportedNextConfig Next config options provided by the user
 * @param userMyTraceLightWebpackPluginConfig MyTraceLightWebpackPlugin options provided by the user
 *
 * @returns The config values next will receive directly from `withMyTraceLightConfig` or when it calls the function returned
 * by `withMyTraceLightConfig`
 */
export function materializeFinalNextConfig(
  exportedNextConfig: ExportedNextConfig,
  runtimePhase?: string,
  mytracelightBuildOptions?: MyTraceLightBuildOptions,
): NextConfigObject {
  const sentrifiedConfig = withMyTraceLightConfig(exportedNextConfig, mytracelightBuildOptions);
  let finalConfigValues = sentrifiedConfig;

  if (typeof sentrifiedConfig === 'function') {
    // for some reason TS won't recognize that `finalConfigValues` is now a NextConfigObject, which is why the cast
    // below is necessary
    finalConfigValues = sentrifiedConfig(runtimePhase ?? defaultRuntimePhase, defaultsObject) as NextConfigObject;
  }

  return finalConfigValues as NextConfigObject;
}

/**
 * Derive the final values of all webpack config options, by first applying `constructWebpackConfigFunction` and then
 * running the resulting function. Since the `entry` property of the resulting object is itself a function, also call
 * that.
 *
 * @param options An object including the following:
 *   - `exportedNextConfig` Next config options provided by the user
 *   - `userMyTraceLightWebpackPluginConfig` MyTraceLightWebpackPlugin options provided by the user
 *   - `incomingWebpackConfig` The existing webpack config, passed to the function as `config`
 *   - `incomingWebpackBuildContext` The existing webpack build context, passed to the function as `options`
 *
 * @returns The webpack config values next will use when it calls the function that `createFinalWebpackConfig` returns
 */
export async function materializeFinalWebpackConfig(options: {
  exportedNextConfig: ExportedNextConfig;
  incomingWebpackConfig: WebpackConfigObject;
  incomingWebpackBuildContext: BuildContext;
  mytracelightBuildTimeOptions?: MyTraceLightBuildOptions;
  releaseName?: string;
  routeManifest?: any;
  nextJsVersion?: string;
  useRunAfterProductionCompileHook?: boolean;
}): Promise<WebpackConfigObjectWithModuleRules> {
  const { exportedNextConfig, incomingWebpackConfig, incomingWebpackBuildContext } = options;

  // if the user's next config is a function, run it so we have access to the values
  const materializedUserNextConfig =
    typeof exportedNextConfig === 'function'
      ? await exportedNextConfig('phase-production-build', defaultsObject)
      : exportedNextConfig;

  // get the webpack config function we'd normally pass back to next
  const webpackConfigFunction = constructWebpackConfigFunction({
    userNextConfig: materializedUserNextConfig,
    userMyTraceLightOptions: options.mytracelightBuildTimeOptions || {},
    releaseName: options.releaseName,
    routeManifest: options.routeManifest,
    nextJsVersion: options.nextJsVersion,
    useRunAfterProductionCompileHook:
      options.useRunAfterProductionCompileHook ?? options.mytracelightBuildTimeOptions?.useRunAfterProductionCompileHook,
    sourceMapUploadStepRuns: true,
    vercelCronsConfigResult: { config: undefined, strategy: undefined },
  });

  // call it to get concrete values for comparison
  const finalWebpackConfigValue = webpackConfigFunction(incomingWebpackConfig, incomingWebpackBuildContext);
  const webpackEntryProperty = finalWebpackConfigValue.entry as EntryPropertyFunction;
  finalWebpackConfigValue.entry = await webpackEntryProperty();

  return finalWebpackConfigValue as WebpackConfigObjectWithModuleRules;
}
