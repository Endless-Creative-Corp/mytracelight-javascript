import type { Client } from '@mytracelight/core';
import * as MyTraceLightCore from '@mytracelight/core';
import type { IncomingMessage, ServerResponse } from 'http';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import {
  wrapGetInitialPropsWithMyTraceLight,
  wrapGetServerSidePropsWithMyTraceLight,
  wrapMiddlewareWithMyTraceLight,
} from '../../src/common';
import type { EdgeRouteHandler } from '../../src/edge/types';

const startSpanManualSpy = vi.spyOn(MyTraceLightCore, 'startSpanManual');

describe('data-fetching function wrappers should not create manual spans', () => {
  const route = '/tricks/[trickName]';
  let req: IncomingMessage;
  let res: ServerResponse;

  beforeEach(() => {
    req = { headers: {}, url: 'http://dogs.are.great/tricks/kangaroo' } as IncomingMessage;
    res = { end: vi.fn() } as unknown as ServerResponse;

    vi.spyOn(MyTraceLightCore, 'hasSpansEnabled').mockReturnValue(true);
    vi.spyOn(MyTraceLightCore, 'getClient').mockImplementation(() => {
      return {
        getOptions: () => ({}),
        getDsn: () => {},
      } as Client;
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  test('wrapGetServerSidePropsWithMyTraceLight', async () => {
    const origFunction = vi.fn(async () => ({ props: {} }));

    const wrappedOriginal = wrapGetServerSidePropsWithMyTraceLight(origFunction, route);
    await wrappedOriginal({ req, res } as any);

    expect(startSpanManualSpy).not.toHaveBeenCalled();
  });

  test('wrapGetInitialPropsWithMyTraceLight', async () => {
    const origFunction = vi.fn(async () => ({}));

    const wrappedOriginal = wrapGetInitialPropsWithMyTraceLight(origFunction);
    await wrappedOriginal({ req, res, pathname: route } as any);

    expect(startSpanManualSpy).not.toHaveBeenCalled();
  });

  test('wrapped function sets route backfill attribute when called within an active span', async () => {
    const mockSetAttribute = vi.fn();
    const mockSetAttributes = vi.fn();
    const mockGetActiveSpan = vi.spyOn(MyTraceLightCore, 'getActiveSpan').mockReturnValue({
      setAttribute: mockSetAttribute,
      setAttributes: mockSetAttributes,
    } as any);
    const mockGetRootSpan = vi.spyOn(MyTraceLightCore, 'getRootSpan').mockReturnValue({
      setAttribute: mockSetAttribute,
      setAttributes: mockSetAttributes,
    } as any);

    const origFunction = vi.fn(async () => ({ props: {} }));
    const wrappedOriginal = wrapGetServerSidePropsWithMyTraceLight(origFunction, route);

    await wrappedOriginal({ req, res } as any);

    expect(mockGetActiveSpan).toHaveBeenCalled();
    expect(mockGetRootSpan).toHaveBeenCalled();
    expect(mockSetAttribute).toHaveBeenCalledWith('mytracelight.route_backfill', '/tricks/[trickName]');
  });

  test('wrapped function does not set route backfill attribute for /_error route', async () => {
    const mockSetAttribute = vi.fn();
    const mockSetAttributes = vi.fn();
    const mockGetActiveSpan = vi.spyOn(MyTraceLightCore, 'getActiveSpan').mockReturnValue({
      setAttribute: mockSetAttribute,
      setAttributes: mockSetAttributes,
    } as any);
    const mockGetRootSpan = vi.spyOn(MyTraceLightCore, 'getRootSpan').mockReturnValue({
      setAttribute: mockSetAttribute,
      setAttributes: mockSetAttributes,
    } as any);

    const origFunction = vi.fn(async () => ({ props: {} }));
    const wrappedOriginal = wrapGetServerSidePropsWithMyTraceLight(origFunction, '/_error');

    await wrappedOriginal({ req, res } as any);

    expect(mockGetActiveSpan).toHaveBeenCalled();
    expect(mockGetRootSpan).not.toHaveBeenCalled();
    expect(mockSetAttribute).not.toHaveBeenCalled();
  });
});

describe('wrapMiddlewareWithMyTraceLight', () => {
  afterEach(() => {
    vi.clearAllMocks();
    if ('_mytracelightTunnelRoute' in globalThis) {
      delete (globalThis as any)._mytracelightTunnelRoute;
    }
  });

  test('should process normal request and call original function', async () => {
    const mockReturnValue = { status: 200 };
    const origFunction: EdgeRouteHandler = vi.fn(async (..._args) => mockReturnValue);
    const wrappedOriginal = wrapMiddlewareWithMyTraceLight(origFunction);

    const mockRequest = new Request('https://example.com/api/users', { method: 'GET' });

    const result = await wrappedOriginal(mockRequest);

    expect(origFunction).toHaveBeenCalledWith(mockRequest);
    expect(result).toBe(mockReturnValue);
  });

  test('should handle non-Request arguments', async () => {
    const mockReturnValue = { status: 200 };
    const origFunction: EdgeRouteHandler = vi.fn(async (..._args) => mockReturnValue);
    const wrappedOriginal = wrapMiddlewareWithMyTraceLight(origFunction);

    const mockArgs = { someProperty: 'value' };

    const result = await wrappedOriginal(mockArgs);

    expect(origFunction).toHaveBeenCalledWith(mockArgs);
    expect(result).toBe(mockReturnValue);
  });

  test('should handle errors in middleware function', async () => {
    const testError = new Error('Test middleware error');
    const origFunction: EdgeRouteHandler = vi.fn(async (..._args) => {
      throw testError;
    });
    const wrappedOriginal = wrapMiddlewareWithMyTraceLight(origFunction);

    const mockRequest = new Request('https://example.com/api/users');

    await expect(wrappedOriginal(mockRequest)).rejects.toThrow('Test middleware error');
    expect(origFunction).toHaveBeenCalledWith(mockRequest);
  });

  test('should run the middleware for requests to the tunnel route', async () => {
    (globalThis as any)._mytracelightTunnelRoute = '/monitoring';

    const mockReturnValue = { status: 200 };
    const origFunction: EdgeRouteHandler = vi.fn(async (..._args) => mockReturnValue);
    const wrappedOriginal = wrapMiddlewareWithMyTraceLight(origFunction);

    const mockRequest = new Request('https://example.com/monitoring?o=123&p=456', { method: 'POST' });

    const result = await wrappedOriginal(mockRequest);

    expect(origFunction).toHaveBeenCalledWith(mockRequest);
    expect(result).toBe(mockReturnValue);
  });
});
