import { addServerImports, createResolver } from '@nuxt/kit';
import type { Nitro } from 'nitropack/types';
import * as path from 'path';
import type { InputPluginOption } from 'rollup';
import { addNitroBuildPlugin } from './utils';

/**
 * Adds a server import for the middleware instrumentation.
 */
export function addMiddlewareImports(): void {
  addServerImports([
    {
      name: 'wrapMiddlewareHandlerWithMyTraceLight',
      from: createResolver(import.meta.url).resolve('./runtime/hooks/wrapMiddlewareHandler'),
    },
  ]);
}

/**
 * Adds middleware instrumentation to the Nitro build.
 *
 * @param nitro Nitro instance
 * @param isNitroV3 Whether the app builds with Nitro v3 (Nuxt 5)
 */
export function addMiddlewareInstrumentation(nitro: Nitro, isNitroV3: boolean): void {
  addNitroBuildPlugin(nitro, () => middlewareInstrumentationPlugin(nitro, isNitroV3));
}

/**
 * Creates a rollup plugin for the middleware instrumentation by transforming the middleware code.
 *
 * @param nitro Nitro instance
 * @param isNitroV3 Whether the app builds with Nitro v3 (Nuxt 5)
 * @returns The rollup plugin for the middleware instrumentation.
 */
function middlewareInstrumentationPlugin(nitro: Nitro, isNitroV3: boolean): InputPluginOption {
  const middlewareFiles = new Set<string>();
  const wrapperModule = isNitroV3 ? '#imports/server' : '#imports';

  return {
    name: 'mytracelight-nuxt-middleware-instrumentation',
    buildStart() {
      // Collect middleware files during build start
      nitro.scannedHandlers?.forEach(({ middleware, handler }) => {
        if (middleware && handler) {
          middlewareFiles.add(handler);
        }
      });
    },
    transform(code: string, id: string) {
      // Only transform files we've identified as middleware
      if (middlewareFiles.has(id)) {
        const fileName = path.basename(id);
        return {
          code: wrapMiddlewareCode(code, fileName, wrapperModule),
          map: null,
        };
      }
      return null;
    },
  };
}

/**
 * Wraps the middleware user code to instrument it.
 *
 * @param originalCode The original user code of the middleware.
 * @param fileName The name of the middleware file, used for the span name and logging.
 * @param wrapperModule Import specifier resolving to `wrapMiddlewareHandlerWithMyTraceLight`.
 *
 * @returns The wrapped user code of the middleware.
 */
function wrapMiddlewareCode(originalCode: string, fileName: string, wrapperModule: string): string {
  // Remove common file extensions
  const cleanFileName = fileName.replace(/\.(ts|js|mjs|mts|cts)$/, '');

  return `
import { wrapMiddlewareHandlerWithMyTraceLight } from '${wrapperModule}';

function defineInstrumentedEventHandler(handlerOrObject) {
  return defineEventHandler(wrapMiddlewareHandlerWithMyTraceLight(handlerOrObject, '${cleanFileName}'));
}

function instrumentedEventHandler(handlerOrObject) {
  return eventHandler(wrapMiddlewareHandlerWithMyTraceLight(handlerOrObject, '${cleanFileName}'));
}

function defineInstrumentedHandler(handlerOrObject) {
  return defineHandler(wrapMiddlewareHandlerWithMyTraceLight(handlerOrObject, '${cleanFileName}'));
}

${originalCode
  .replace(/defineEventHandler\(/g, 'defineInstrumentedEventHandler(')
  .replace(/eventHandler\(/g, 'instrumentedEventHandler(')
  .replace(/defineHandler\(/g, 'defineInstrumentedHandler(')}
`;
}
