import { createMyTraceLightBuildPluginManager } from '@mytracelight/bundler-plugins/core';
import { createMyTraceLightNitroModule } from '@mytracelight/server-utils/nitro';
import type { MyTraceLightNitroModule, MyTraceLightNitroOptions } from '@mytracelight/server-utils/nitro';

export type { MyTraceLightNitroModule, MyTraceLightNitroOptions };

/**
 * Nitro module that sets up MyTraceLight for a Nitro app on Node.js. It imports `mytracelight.server.config.ts` before the
 * app's other plugins, captures the errors of the app and its tasks, turns on Nitro's tracing channels, adds
 * the build-time instrumentation of server-side dependencies, and uploads the server source maps.
 *
 * @example
 * ```ts
 * // nitro.config.ts
 * import { mytracelightNitro } from '@mytracelight/node/nitro';
 * export default defineNitroConfig({ modules: [mytracelightNitro({ org: '__ORG__', project: '__PROJECT__' })] });
 *
 * // mytracelight.server.config.ts
 * import * as MyTraceLight from '@mytracelight/node';
 * MyTraceLight.init({ dsn: '__DSN__', tracesSampleRate: 1 });
 * ```
 */
export function mytracelightNitro(options: MyTraceLightNitroOptions = {}): MyTraceLightNitroModule {
  return createMyTraceLightNitroModule(options, { createBuildPluginManager: createMyTraceLightBuildPluginManager });
}
