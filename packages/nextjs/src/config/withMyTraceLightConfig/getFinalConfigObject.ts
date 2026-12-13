import { getBuildLogger } from '../buildLogger';
import type { NextConfigObject, MyTraceLightBuildOptions } from '../types';
import { getNextjsVersion } from '../util';
import { setUpBuildTimeVariables } from './buildTime';
import type { BundlerInfo } from './getFinalConfigObjectBundlerUtils';
import {
  getBundlerInfo,
  getServerExternalPackagesPatch,
  getTurbopackPatch,
  getTurbopackServerModulesPatch,
  getWebpackPatch,
  maybeConstructTurbopackConfig,
  maybeEnableTurbopackSourcemaps,
  maybeSetTurbopackTreeshakeDefines,
  maybeSetUpRunAfterProductionCompileHook,
  maybeWarnAboutUnsupportedRunAfterProductionCompileHook,
  maybeWarnAboutTurbopackModuleMetadata,
  maybeWarnAboutUnsupportedTurbopack,
  resolveBuildTimeInstrumentationOption,
  resolveUseRunAfterProductionCompileHookOption,
} from './getFinalConfigObjectBundlerUtils';
import {
  getNextMajor,
  maybeCreateRouteManifest,
  maybeGetVercelCronsConfig,
  maybeSetClientTraceMetadataOption,
  maybeSetInstrumentationHookOption,
  maybeSetTurbopackPluginRuntimeStrategyOption,
  maybeSetUpTunnelRouteRewriteRules,
  resolveReleaseName,
  shouldReturnEarlyInExperimentalBuildMode,
  warnIfMissingInstrumentationFile,
  warnIfMissingOnRouterTransitionStartHook,
} from './getFinalConfigObjectUtils';
import { maybeAddReleaseServerTimingHeader } from './release';

/**
 * Materializes the final Next.js config object with MyTraceLight's build-time integrations applied.
 *
 * Note: this mutates `incomingUserNextConfigObject` (to apply defaults).
 */
export function getFinalConfigObject(
  incomingUserNextConfigObject: NextConfigObject,
  userMyTraceLightOptions: MyTraceLightBuildOptions,
): NextConfigObject {
  const releaseName = resolveReleaseName(userMyTraceLightOptions);

  maybeSetUpTunnelRouteRewriteRules(incomingUserNextConfigObject, userMyTraceLightOptions);

  if (shouldReturnEarlyInExperimentalBuildMode(userMyTraceLightOptions.silent)) {
    return incomingUserNextConfigObject;
  }

  const routeManifest = maybeCreateRouteManifest(incomingUserNextConfigObject, userMyTraceLightOptions);
  const vercelCronsConfigResult = maybeGetVercelCronsConfig(userMyTraceLightOptions);
  setUpBuildTimeVariables(incomingUserNextConfigObject, userMyTraceLightOptions, releaseName);
  maybeAddReleaseServerTimingHeader(incomingUserNextConfigObject, userMyTraceLightOptions, releaseName);

  const nextJsVersion = getNextjsVersion();
  const nextMajor = getNextMajor(nextJsVersion);

  maybeSetClientTraceMetadataOption(incomingUserNextConfigObject, nextJsVersion, userMyTraceLightOptions.silent);
  maybeSetInstrumentationHookOption(incomingUserNextConfigObject, nextJsVersion, userMyTraceLightOptions.silent);
  warnIfMissingOnRouterTransitionStartHook(userMyTraceLightOptions);
  warnIfMissingInstrumentationFile(incomingUserNextConfigObject, userMyTraceLightOptions);

  const bundlerInfo = getBundlerInfo(nextJsVersion);
  maybeSetTurbopackPluginRuntimeStrategyOption(
    incomingUserNextConfigObject,
    nextJsVersion,
    bundlerInfo.isTurbopack,
    userMyTraceLightOptions.silent,
  );
  maybeWarnAboutUnsupportedTurbopack(nextJsVersion, bundlerInfo, userMyTraceLightOptions.silent);
  maybeWarnAboutTurbopackModuleMetadata(userMyTraceLightOptions, bundlerInfo);
  maybeWarnAboutApplicationKeyExcludeDependencies(userMyTraceLightOptions, bundlerInfo);
  maybeWarnAboutUnsupportedRunAfterProductionCompileHook(nextJsVersion, userMyTraceLightOptions, bundlerInfo);

  const turboPackConfig = maybeConstructTurbopackConfig(
    incomingUserNextConfigObject,
    userMyTraceLightOptions,
    routeManifest,
    nextJsVersion,
    bundlerInfo,
    vercelCronsConfigResult,
    releaseName,
  );

  const shouldUseRunAfterProductionCompileHook = resolveUseRunAfterProductionCompileHookOption(
    userMyTraceLightOptions,
    bundlerInfo,
  );

  const runAfterProductionCompileHookIsSetUp = maybeSetUpRunAfterProductionCompileHook({
    incomingUserNextConfigObject,
    userMyTraceLightOptions,
    releaseName,
    nextJsVersion,
    bundlerInfo,
    turboPackConfig,
    shouldUseRunAfterProductionCompileHook,
  });

  maybeEnableTurbopackSourcemaps(
    incomingUserNextConfigObject,
    userMyTraceLightOptions,
    bundlerInfo,
    runAfterProductionCompileHookIsSetUp,
  );
  maybeSetTurbopackTreeshakeDefines(incomingUserNextConfigObject, userMyTraceLightOptions, bundlerInfo);

  const buildTimeInstrumentation = resolveBuildTimeInstrumentationOption(userMyTraceLightOptions, bundlerInfo, nextJsVersion);

  return {
    ...incomingUserNextConfigObject,
    ...getServerExternalPackagesPatch(incomingUserNextConfigObject, nextMajor, buildTimeInstrumentation),
    ...getWebpackPatch({
      incomingUserNextConfigObject,
      userMyTraceLightOptions,
      releaseName,
      routeManifest,
      nextJsVersion,
      shouldUseRunAfterProductionCompileHook,
      hookIsSetUp: runAfterProductionCompileHookIsSetUp,
      bundlerInfo,
      vercelCronsConfigResult,
    }),
    ...getTurbopackPatch(bundlerInfo, turboPackConfig),
    ...getTurbopackServerModulesPatch(incomingUserNextConfigObject, bundlerInfo),
  };
}

function maybeWarnAboutApplicationKeyExcludeDependencies(
  userMyTraceLightOptions: MyTraceLightBuildOptions,
  bundlerInfo: BundlerInfo,
): void {
  if (!userMyTraceLightOptions.applicationKeyExcludeDependencies) {
    return;
  }

  const logger = getBuildLogger(userMyTraceLightOptions.silent);
  if (!userMyTraceLightOptions.applicationKey) {
    logger.warn(
      '[@mytracelight/nextjs] `applicationKeyExcludeDependencies` requires `applicationKey` and has no effect without it.',
    );
  } else if (bundlerInfo.isWebpack) {
    logger.warn(
      '[@mytracelight/nextjs] `applicationKeyExcludeDependencies` only applies to Turbopack builds and has no effect on webpack builds.',
    );
  }
}
