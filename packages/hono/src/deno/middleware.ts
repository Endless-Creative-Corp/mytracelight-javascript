import { debug } from '@mytracelight/core';
import type { DenoOptions } from '@mytracelight/deno';
import { init } from './sdk';
import {
  applyHonoPatches,
  createHonoRequestMiddleware,
  type MyTraceLightHonoMiddlewareOptions,
} from '@mytracelight/server-utils/no-diagnostic-channels';
import type { Env, Hono, MiddlewareHandler } from 'hono';

export interface HonoDenoOptions extends DenoOptions, MyTraceLightHonoMiddlewareOptions {}

/**
 * MyTraceLight middleware for Hono running in a Deno runtime environment.
 */
export const mytracelight = <E extends Env>(app: Hono<E>, options: HonoDenoOptions): MiddlewareHandler => {
  options.debug && debug.log('Initialized MyTraceLight Hono middleware (Deno)');

  init(options);

  applyHonoPatches(app);

  return createHonoRequestMiddleware({ runtime: 'deno', shouldHandleError: options.shouldHandleError });
};
