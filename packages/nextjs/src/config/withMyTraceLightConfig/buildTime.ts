import * as childProcess from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import type { NextConfigObject, MyTraceLightBuildOptions } from '../types';
import { isTracingExcludedAtBuildTime } from '../webpack';
import { hasOnlyAppRouterPages } from './pagesRouterDetection';
import { shouldInjectReleaseIntoClient } from './release';
import { getTunnelRouteInjectedValues } from './tunnel';

/**
 * Adds MyTraceLight-related build-time variables to `nextConfig.env`.
 *
 * Note: this mutates `userNextConfig`.
 *
 * @param userNextConfig - The user's Next.js config object
 * @param userMyTraceLightOptions - The MyTraceLight build options passed to `withMyTraceLightConfig`
 * @param releaseName - The resolved release name, if any
 * @param projectDir - The Next.js project root
 */
export function setUpBuildTimeVariables(
  userNextConfig: NextConfigObject,
  userMyTraceLightOptions: MyTraceLightBuildOptions,
  releaseName: string | undefined,
  projectDir: string = process.cwd(),
): void {
  const assetPrefix = userNextConfig.assetPrefix || userNextConfig.basePath || '';
  const basePath = userNextConfig.basePath ?? '';

  const buildTimeVariables: Record<string, string> = {
    // Make sure that if we have a windows path, the backslashes are interpreted as such (rather than as escape
    // characters)
    _mytracelightRewriteFramesDistDir: userNextConfig.distDir?.replace(/\\/g, '\\\\') || '.next',
    // Get the path part of `assetPrefix`, minus any trailing slash. (We use a placeholder for the origin if
    // `assetPrefix` doesn't include one. Since we only care about the path, it doesn't matter what it is.)
    _mytracelightRewriteFramesAssetPrefixPath: assetPrefix
      ? new URL(assetPrefix, 'http://dogs.are.great').pathname.replace(/\/$/, '')
      : '',
    ...getTunnelRouteInjectedValues(userNextConfig, userMyTraceLightOptions),
  };

  if (userNextConfig.assetPrefix) {
    buildTimeVariables._assetsPrefix = userNextConfig.assetPrefix;
  }

  if (userMyTraceLightOptions._experimental?.thirdPartyOriginStackFrames) {
    buildTimeVariables._experimentalThirdPartyOriginStackFrames = 'true';
  }

  if (basePath) {
    buildTimeVariables._mytracelightBasePath = basePath;
  }

  // Next redirects a POST to the tunnel path without the slash, so the browser posts to the one with it.
  if (userNextConfig.trailingSlash) {
    buildTimeVariables._mytracelightTrailingSlash = 'true';
  }

  if (userNextConfig.assetPrefix) {
    buildTimeVariables._mytracelightAssetPrefix = userNextConfig.assetPrefix;
  }

  if (userMyTraceLightOptions._experimental?.thirdPartyOriginStackFrames) {
    buildTimeVariables._experimentalThirdPartyOriginStackFrames = 'true';
  }

  // `env` is inlined into the client bundles too. The server SDK also reads the injected global.
  if (releaseName && shouldInjectReleaseIntoClient(userNextConfig, userMyTraceLightOptions)) {
    buildTimeVariables._mytracelightRelease = releaseName;
  }

  // The client only waits for a late trace meta tag when a document can resume a prerendered shell.
  if (userNextConfig.cacheComponents) {
    buildTimeVariables._mytracelightCacheComponents = 'true';
  }

  if (userMyTraceLightOptions.deterministicPrerenders) {
    buildTimeVariables._mytracelightDeterministicPrerenders = 'true';
  }

  // See `getDefaultIntegrations` in `client/index.ts`.
  if (isTracingExcludedAtBuildTime(userNextConfig, userMyTraceLightOptions)) {
    buildTimeVariables._mytracelightTracing = 'false';
  }

  // See `client/routing/nextRoutingInstrumentation.ts`.
  if (hasOnlyAppRouterPages(projectDir)) {
    buildTimeVariables._mytracelightHasPagesRouter = 'false';
  }

  if (typeof userNextConfig.env === 'object') {
    userNextConfig.env = { ...buildTimeVariables, ...userNextConfig.env };
  } else if (userNextConfig.env === undefined) {
    userNextConfig.env = buildTimeVariables;
  }
}

/**
 * Returns the current git SHA (HEAD), if available.
 *
 * This is a best-effort helper and returns `undefined` if git isn't available or the cwd isn't a git repo.
 */
export function getGitRevision(): string | undefined {
  let gitRevision: string | undefined;
  try {
    gitRevision = childProcess
      .execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true })
      .toString()
      .trim();
  } catch {
    // noop
  }
  return gitRevision;
}

/**
 * Reads the project's `instrumentation-client.(js|ts)` file contents, if present.
 *
 * @returns The file contents, or `undefined` if the file can't be found/read
 */
export function getInstrumentationClientFileContents(): string | void {
  const potentialInstrumentationClientFileLocations = [
    ['src', 'instrumentation-client.ts'],
    ['src', 'instrumentation-client.js'],
    ['instrumentation-client.ts'],
    ['instrumentation-client.js'],
  ];

  for (const pathSegments of potentialInstrumentationClientFileLocations) {
    try {
      return fs.readFileSync(path.join(process.cwd(), ...pathSegments), 'utf-8');
    } catch {
      // noop
    }
  }
}
