import {
  addNonEnumerableProperty,
  captureException,
  getClient,
  hasSpanStreamingEnabled,
  startSpan,
} from '@mytracelight/core';
import type { MyTraceLightGlobalFunctionMiddleware, MyTraceLightGlobalRequestMiddleware } from '../common/types';
import { MYTRACELIGHT_INTERNAL } from './middleware';
import {
  CODE_FILE_PATH,
  CODE_FUNCTION_NAME,
  HTTP_REQUEST_METHOD,
  MYTRACELIGHT_DESCRIPTION,
  MYTRACELIGHT_OP,
  MYTRACELIGHT_ORIGIN,
} from '@mytracelight/conventions/attributes';
import { FUNCTION } from '@mytracelight/conventions/op';

type ServerFnMeta = {
  name?: string;
  filename?: string;
};

function createMyTraceLightMiddlewareHandler(mechanismType: string) {
  return async function mytracelightMiddlewareHandler({ next }: { next: () => Promise<unknown> }): Promise<unknown> {
    try {
      return await next();
    } catch (e) {
      captureException(e, {
        mechanism: { type: mechanismType, handled: false },
      });
      throw e;
    }
  };
}

function createMyTraceLightFunctionMiddlewareHandler(mechanismType: string) {
  return function mytracelightFunctionMiddlewareHandler({
    next,
    serverFnMeta,
    method = 'GET',
  }: {
    next: () => Promise<unknown>;
    serverFnMeta?: ServerFnMeta;
    method?: string;
  }): Promise<unknown> {
    const functionName = serverFnMeta?.name || 'serverFn';
    const description = `${method} /_serverFn/${functionName}`;
    const client = getClient();
    const hasSpanStreaming = !!client && hasSpanStreamingEnabled(client);

    return startSpan(
      {
        // With span streaming, a `function` span is named after the function it wraps.
        name: hasSpanStreaming ? functionName : description,
        attributes: {
          [MYTRACELIGHT_ORIGIN]: 'auto.function.tanstackstart.server',
          [MYTRACELIGHT_OP]: FUNCTION,
          [CODE_FUNCTION_NAME]: functionName,
          [HTTP_REQUEST_METHOD]: method,
          // Relay infers a `function` span's description from `code.function.name` alone, which drops the path.
          ...(hasSpanStreaming && { [MYTRACELIGHT_DESCRIPTION]: description }),
          ...(serverFnMeta?.filename && { [CODE_FILE_PATH]: serverFnMeta.filename }),
        },
      },
      async () => {
        try {
          return await next();
        } catch (e) {
          captureException(e, {
            mechanism: { type: mechanismType, handled: false },
          });
          throw e;
        }
      },
    );
  };
}

/**
 * Global request middleware that captures errors from API route requests.
 * Should be added as the first entry in the `requestMiddleware` array of `createStart()`.
 */
export const mytracelightGlobalRequestMiddleware: MyTraceLightGlobalRequestMiddleware = {
  // `~types`/`_types` only exist on the type level in TanStack Start middlewares and hold no runtime value
  '~types': undefined as unknown as MyTraceLightGlobalRequestMiddleware['~types'],
  _types: undefined as unknown as MyTraceLightGlobalRequestMiddleware['_types'],

  options: {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    server: createMyTraceLightMiddlewareHandler('auto.middleware.tanstackstart.request') as (...args: any[]) => any,
  },
};

/**
 * Global function middleware that creates a span for each server function invocation and captures its errors.
 * Should be added as the first entry in the `functionMiddleware` array of `createStart()`.
 */
export const mytracelightGlobalFunctionMiddleware: MyTraceLightGlobalFunctionMiddleware = {
  // `~types`/`_types` only exist on the type level in TanStack Start middlewares and hold no runtime value
  '~types': undefined as unknown as MyTraceLightGlobalFunctionMiddleware['~types'],
  _types: undefined as unknown as MyTraceLightGlobalFunctionMiddleware['_types'],

  options: {
    server: createMyTraceLightFunctionMiddlewareHandler('auto.middleware.tanstackstart.server_function') as (
      ...args: any[] // eslint-disable-line @typescript-eslint/no-explicit-any
    ) => any, // eslint-disable-line @typescript-eslint/no-explicit-any
  },
};

// Mark as internal so the Vite auto-instrumentation plugin skips these middleware
addNonEnumerableProperty(mytracelightGlobalRequestMiddleware, MYTRACELIGHT_INTERNAL, true);
addNonEnumerableProperty(mytracelightGlobalFunctionMiddleware, MYTRACELIGHT_INTERNAL, true);
