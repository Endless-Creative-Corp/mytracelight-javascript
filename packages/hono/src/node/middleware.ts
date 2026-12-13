import { consoleSandbox, debug, getClient } from '@mytracelight/core';
import type { NodeOptions } from '@mytracelight/node';
import { applyHonoPatches, createHonoRequestMiddleware, type MyTraceLightHonoMiddlewareOptions } from '@mytracelight/server-utils';
import type { Env, Hono, MiddlewareHandler } from 'hono';

export interface HonoNodeOptions extends NodeOptions {}

/**
 * MyTraceLight middleware for Hono applications running in a Node.js environment.
 *
 * This middleware enhances your Hono application by automatically instrumenting incoming requests and outgoing responses.
 * It also applies the necessary patches to ensure MyTraceLight captures execution context correctly in Node.js.
 *
 * **Note:** You must initialize MyTraceLight separately before using this middleware. Typically, this is done by calling `MyTraceLight.init()` in an `instrument.ts` file and loading it via the Node `--import` flag.
 */
export const mytracelight = <E extends Env>(app: Hono<E>, options?: MyTraceLightHonoMiddlewareOptions): MiddlewareHandler => {
  const mytracelightClient = getClient();
  if (mytracelightClient === undefined) {
    consoleSandbox(() => {
      console.warn(
        '[@mytracelight/hono] MyTraceLight is not initialized. Call `init()` from `@mytracelight/hono/node` in an `instrument.ts` file loaded via `--import` to set up MyTraceLight for your application.',
      );
    });
  } else {
    const isInitializedWithHonoSdk = mytracelightClient.getOptions()._metadata?.sdk?.name === 'mytracelight.javascript.hono';

    if (!isInitializedWithHonoSdk) {
      consoleSandbox(() => {
        console.warn(
          '[MyTraceLight] MyTraceLight was not initialized with `@mytracelight/hono/node`. Please import from `@mytracelight/hono/node` to ensure Hono-specific instrumentation is applied correctly.',
        );
      });
    } else {
      mytracelightClient.getOptions().debug &&
        debug.log('MyTraceLight is initialized, proceeding to set up Hono `mytracelight` middleware.');
    }
  }

  applyHonoPatches(app);

  return createHonoRequestMiddleware({ runtime: 'node', shouldHandleError: options?.shouldHandleError });
};
