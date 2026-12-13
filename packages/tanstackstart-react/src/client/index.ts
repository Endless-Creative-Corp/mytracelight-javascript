// import/export got a false positive, and affects most of our index barrel files
// can be removed once following issue is fixed: https://github.com/import-js/eslint-plugin-import/issues/703
/* eslint-disable import/export */
import type {
  MyTraceLightGlobalFunctionMiddleware,
  MyTraceLightGlobalRequestMiddleware,
  TanStackMiddlewareBase,
} from '../common/types';
import type { CreateMyTraceLightTunnelRouteOptions } from '../server/tunnelRoute';

export * from '@mytracelight/react';

export { init } from './sdk';

/**
 * No-op stub for client-side builds.
 * The actual implementation is server-only, but this stub is needed to prevent build errors.
 */
export function wrapMiddlewaresWithMyTraceLight<T extends TanStackMiddlewareBase>(middlewares: Record<string, T>): T[] {
  return Object.values(middlewares);
}

/**
 * No-op stub for client-side builds.
 * The actual implementation is server-only, but this stub is needed to prevent rendering errors.
 */
export const mytracelightGlobalRequestMiddleware: MyTraceLightGlobalRequestMiddleware = {
  '~types': undefined as unknown as MyTraceLightGlobalRequestMiddleware['~types'],
  _types: undefined as unknown as MyTraceLightGlobalRequestMiddleware['_types'],
  options: {},
};

/**
 * No-op stub for client-side builds.
 * The actual implementation is server-only, but this stub is needed to prevent rendering errors.
 */
export const mytracelightGlobalFunctionMiddleware: MyTraceLightGlobalFunctionMiddleware = {
  '~types': undefined as unknown as MyTraceLightGlobalFunctionMiddleware['~types'],
  _types: undefined as unknown as MyTraceLightGlobalFunctionMiddleware['_types'],
  options: {},
};

/**
 * No-op stub for client-side builds.
 * The actual implementation is server-only, but this stub is needed to prevent rendering errors.
 */
export function createMyTraceLightTunnelRoute(_options: CreateMyTraceLightTunnelRouteOptions): {
  handlers: {
    POST: () => Promise<Response>;
  };
} {
  return {
    handlers: {
      POST: async () => new Response(null, { status: 500 }),
    },
  };
}

/**
 * No-op stub for client-side builds.
 * The actual implementation is server-only, but this stub is needed so the managed tunnel route module
 * can statically import it (the call is server-guarded and tree-shaken from the client bundle).
 */
export function registerMyTraceLightServerTunnelRoute(_path: string): void {}

/**
 * No-op stub for client-side builds. The server entry that calls it only runs on the server.
 *
 * @internal
 */
export function setTunnelRoute(_tunnelRoute?: unknown, _basePath?: string): void {}
