import * as MyTraceLightCore from '@mytracelight/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { wrapMiddlewareWithMyTraceLight } from '../../src/common/wrapMiddlewareWithMyTraceLight';

describe('wrapMiddlewareWithMyTraceLight', () => {
  beforeEach(() => {
    vi.spyOn(MyTraceLightCore, 'captureException').mockReturnValue('');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('does not start its own span when the Next.js OTEL root span is already active', async () => {
    vi.spyOn(MyTraceLightCore, 'getActiveSpan').mockReturnValue({} as MyTraceLightCore.Span);
    vi.spyOn(MyTraceLightCore, 'getRootSpan').mockReturnValue({} as MyTraceLightCore.Span);
    const setCapturedScopesSpy = vi.spyOn(MyTraceLightCore, 'setCapturedScopesOnSpan').mockReturnValue(undefined);
    const startSpanSpy = vi.spyOn(MyTraceLightCore, 'startSpan');

    const handler = vi.fn(async (_req: Request) => new Response('ok'));
    const wrapped = wrapMiddlewareWithMyTraceLight(handler);

    await wrapped(new Request('https://example.com/foo', { method: 'GET' }));

    // The middleware runs and our forked scopes are bound to the existing OTEL root span...
    expect(handler).toHaveBeenCalledTimes(1);
    expect(setCapturedScopesSpy).toHaveBeenCalledTimes(1);
    // ...but the wrapper never starts a span itself - the `Middleware.execute` span is the transaction.
    expect(startSpanSpy).not.toHaveBeenCalled();
  });

  it('does not start its own span when no span is active', async () => {
    vi.spyOn(MyTraceLightCore, 'getActiveSpan').mockReturnValue(undefined);
    const startSpanSpy = vi.spyOn(MyTraceLightCore, 'startSpan');

    const handler = vi.fn(async (_req: Request) => new Response('ok'));
    const wrapped = wrapMiddlewareWithMyTraceLight(handler);

    await wrapped(new Request('https://example.com/foo', { method: 'GET' }));

    expect(handler).toHaveBeenCalledTimes(1);
    expect(startSpanSpy).not.toHaveBeenCalled();
  });

  it('names errors of the middleware like its segment', async () => {
    const globalWithInjectedValues = MyTraceLightCore.GLOBAL_OBJ as typeof MyTraceLightCore.GLOBAL_OBJ & {
      _mytracelightRouteManifest?: string;
    };
    globalWithInjectedValues._mytracelightRouteManifest = JSON.stringify({
      staticRoutes: [],
      dynamicRoutes: [{ path: '/users/:id', regex: '^/users/([^/]+)$', paramNames: ['id'] }],
    });
    vi.spyOn(MyTraceLightCore, 'getActiveSpan').mockReturnValue(undefined);

    try {
      const transactionNames: (string | undefined)[] = [];
      const wrapped = wrapMiddlewareWithMyTraceLight(async (_req: Request) => {
        transactionNames.push(MyTraceLightCore.getCurrentScope().getScopeData().transactionName);
        return new Response('ok');
      });

      await wrapped(new Request('https://example.com/users/123?tab=posts', { method: 'GET' }));
      await wrapped(new Request('https://example.com/unknown', { method: 'POST' }));

      expect(transactionNames).toEqual(['middleware GET /users/[id]', 'middleware POST']);
    } finally {
      globalWithInjectedValues._mytracelightRouteManifest = undefined;
    }
  });

  it('captures errors thrown by the middleware when a root span is already active', async () => {
    vi.spyOn(MyTraceLightCore, 'getActiveSpan').mockReturnValue({} as MyTraceLightCore.Span);
    vi.spyOn(MyTraceLightCore, 'getRootSpan').mockReturnValue({} as MyTraceLightCore.Span);
    vi.spyOn(MyTraceLightCore, 'setCapturedScopesOnSpan').mockReturnValue(undefined);
    const captureExceptionSpy = vi.spyOn(MyTraceLightCore, 'captureException').mockReturnValue('');

    const error = new Error('boom');
    const handler = vi.fn(async (_req: Request) => {
      throw error;
    });
    const wrapped = wrapMiddlewareWithMyTraceLight(handler);

    await expect(wrapped(new Request('https://example.com/foo', { method: 'GET' }))).rejects.toThrow('boom');

    expect(captureExceptionSpy).toHaveBeenCalledTimes(1);
    expect(captureExceptionSpy).toHaveBeenCalledWith(
      error,
      expect.objectContaining({
        mechanism: { type: 'auto.function.nextjs.wrap_middleware', handled: false },
      }),
    );
  });

  it('captures errors thrown by the middleware when no span is active', async () => {
    vi.spyOn(MyTraceLightCore, 'getActiveSpan').mockReturnValue(undefined);
    const captureExceptionSpy = vi.spyOn(MyTraceLightCore, 'captureException').mockReturnValue('');

    const error = new Error('boom');
    const handler = vi.fn(async (_req: Request) => {
      throw error;
    });
    const wrapped = wrapMiddlewareWithMyTraceLight(handler);

    await expect(wrapped(new Request('https://example.com/foo', { method: 'GET' }))).rejects.toThrow('boom');

    expect(captureExceptionSpy).toHaveBeenCalledTimes(1);
  });
});
