import type { BunOptions } from '@mytracelight/bun';
import { debug } from '@mytracelight/core';
import { init } from './sdk';
import { applyHonoPatches, createHonoRequestMiddleware, type MyTraceLightHonoMiddlewareOptions } from '@mytracelight/server-utils';
import type { Env, Hono, MiddlewareHandler } from 'hono';

export interface HonoBunOptions extends BunOptions, MyTraceLightHonoMiddlewareOptions {}

/**
 * MyTraceLight middleware for Hono running in a Bun runtime environment.
 */
export const mytracelight = <E extends Env>(app: Hono<E>, options: HonoBunOptions): MiddlewareHandler => {
  options.debug && debug.log('Initialized MyTraceLight Hono middleware (Bun)');

  init(options);

  applyHonoPatches(app);

  return createHonoRequestMiddleware({ runtime: 'bun', shouldHandleError: options.shouldHandleError });
};
