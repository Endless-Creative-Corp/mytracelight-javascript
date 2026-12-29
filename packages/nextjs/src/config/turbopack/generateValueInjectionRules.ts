import * as path from 'path';
import type { VercelCronsConfig } from '../../common/types';
import { getClientRouteManifest } from '../manifest/createRouteManifest';
import type { RouteManifest } from '../manifest/types';
import type { JSONValue, TurbopackMatcherWithRule } from '../types';
import type { TunnelRouteInjectedValues } from '../withMyTraceLightConfig/tunnel';
import { supportsTurbopackRuleCondition } from '../util';

/**
 * Generate the value injection rules for client and server in turbopack config.
 */
export function generateValueInjectionRules({
  routeManifest,
  nextJsVersion,
  tunnelRouteValues,
  vercelCronsConfig,
  releaseName,
  distDirName,
  basePath,
  deterministicPrerenders,
}: {
  routeManifest?: RouteManifest;
  nextJsVersion?: string;
  tunnelRouteValues?: TunnelRouteInjectedValues;
  vercelCronsConfig?: VercelCronsConfig;
  releaseName?: string;
  distDirName?: string;
  basePath?: string;
  deterministicPrerenders?: boolean;
}): TurbopackMatcherWithRule[] {
  const rules: TurbopackMatcherWithRule[] = [];
  const isomorphicValues: Record<string, JSONValue> = { ...tunnelRouteValues };
  let clientValues: Record<string, JSONValue> = {};
  let serverValues: Record<string, JSONValue> = {};

  if (nextJsVersion) {
    // This is used to determine version-based dev-symbolication behavior
    isomorphicValues._mytracelightNextJsVersion = nextJsVersion;
  }

  // The server reads it to serve the managed tunnel under the base path.
  if (basePath) {
    isomorphicValues._mytracelightBasePath = basePath;
  }

  // The client names navigations with it, the server names proxy runs after the route of the request, which can also
  // be a route handler.
  if (routeManifest) {
    clientValues._mytracelightRouteManifest = JSON.stringify(getClientRouteManifest(routeManifest));
    serverValues._mytracelightRouteManifest = JSON.stringify(routeManifest);
  }

  // Inject Vercel crons config for server-side cron auto-instrumentation
  if (vercelCronsConfig) {
    serverValues._mytracelightVercelCronsConfig = JSON.stringify(vercelCronsConfig);
  }
  // Next.js inlines the values of `nextConfig.env` and `process.turbopack` only into code it compiles. These globals are
  // for a server SDK that Next.js does not compile, e.g. one in `serverExternalPackages`.
  serverValues._mytracelightTurbopack = true;
  if (releaseName) {
    serverValues._mytracelightRelease = releaseName;
  }
  if (distDirName) {
    serverValues._mytracelightRewriteFramesDistDir = distDirName;
  }
  if (deterministicPrerenders) {
    serverValues._mytracelightDeterministicPrerenders = 'true';
  }

  if (Object.keys(isomorphicValues).length > 0) {
    clientValues = { ...clientValues, ...isomorphicValues };
    serverValues = { ...serverValues, ...isomorphicValues };
  }

  const hasConditionSupport = nextJsVersion ? supportsTurbopackRuleCondition(nextJsVersion) : false;

  // Client value injection
  if (Object.keys(clientValues).length > 0) {
    rules.push({
      matcher: '**/instrumentation-client.*',
      rule: {
        // Only run on user code, not node_modules or Next.js internals
        // condition field is only supported in Next.js 16+
        ...(hasConditionSupport ? { condition: { not: 'foreign' } } : {}),
        loaders: [
          {
            loader: path.resolve(__dirname, '..', 'loaders', 'valueInjectionLoader.js'),
            options: {
              values: clientValues,
            },
          },
        ],
      },
    });
  }

  // Server value injection
  if (Object.keys(serverValues).length > 0) {
    rules.push({
      matcher: '**/instrumentation.*',
      rule: {
        // Only run on user code, not node_modules or Next.js internals
        // condition field is only supported in Next.js 16+
        ...(hasConditionSupport ? { condition: { not: 'foreign' } } : {}),
        loaders: [
          {
            loader: path.resolve(__dirname, '..', 'loaders', 'valueInjectionLoader.js'),
            options: {
              values: serverValues,
            },
          },
        ],
      },
    });
  }

  return rules;
}
