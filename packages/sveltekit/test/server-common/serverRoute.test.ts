import { MYTRACELIGHT_OP, MYTRACELIGHT_ORIGIN } from '@mytracelight/conventions/attributes';
import type { Client } from '@mytracelight/core';
import * as MyTraceLightCore from '@mytracelight/core';
import type { NumericRange, RequestEvent } from '@sveltejs/kit';
import { error, redirect } from '@sveltejs/kit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { wrapServerRouteWithMyTraceLight } from '../../src/server';

describe('wrapServerRouteWithMyTraceLight', () => {
  const originalRouteHandler = vi.fn();

  const getRequestEventMock = () =>
    ({
      request: {
        method: 'GET',
      },
      route: {
        id: '/api/users/:id',
      },
    }) as RequestEvent;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('wraps a server route span around the original server route handler', () => {
    const startSpanSpy = vi.spyOn(MyTraceLightCore, 'startSpan');

    it('assigns the route id as name if available', () => {
      const wrappedRouteHandler = wrapServerRouteWithMyTraceLight(originalRouteHandler);

      wrappedRouteHandler(getRequestEventMock());

      expect(startSpanSpy).toHaveBeenCalledWith(
        {
          attributes: {
            [MYTRACELIGHT_OP]: 'function',
            'code.function.name': 'GET',
            [MYTRACELIGHT_ORIGIN]: 'auto.function.sveltekit',
            'http.request.method': 'GET',
            'http.route': '/api/users/:id',
          },
          name: 'GET /api/users/:id',
          onlyIfParent: true,
        },
        expect.any(Function),
      );

      expect(originalRouteHandler).toHaveBeenCalledTimes(1);
    });

    it('falls back to a generic name if route id is not available', () => {
      const wrappedRouteHandler = wrapServerRouteWithMyTraceLight(originalRouteHandler);

      wrappedRouteHandler({ ...getRequestEventMock(), route: undefined } as unknown as RequestEvent);

      expect(startSpanSpy).toHaveBeenCalledWith(
        {
          attributes: {
            [MYTRACELIGHT_OP]: 'function',
            'code.function.name': 'GET',
            [MYTRACELIGHT_ORIGIN]: 'auto.function.sveltekit',
            'http.request.method': 'GET',
          },
          name: 'GET Server Route',
          onlyIfParent: true,
        },
        expect.any(Function),
      );

      expect(originalRouteHandler).toHaveBeenCalledTimes(1);
    });

    describe('with span streaming enabled', () => {
      beforeEach(() => {
        vi.spyOn(MyTraceLightCore, 'getClient').mockImplementation(
          () => ({ getOptions: () => ({ traceLifecycle: 'stream' }) }) as unknown as Client,
        );
      });

      afterEach(() => {
        vi.mocked(MyTraceLightCore.getClient).mockRestore();
      });

      it('names the span after the handler function and keeps the route in the description', () => {
        const wrappedRouteHandler = wrapServerRouteWithMyTraceLight(originalRouteHandler);

        wrappedRouteHandler(getRequestEventMock());

        expect(startSpanSpy).toHaveBeenCalledWith(
          {
            attributes: {
              [MYTRACELIGHT_OP]: 'function',
              'code.function.name': 'GET',
              [MYTRACELIGHT_ORIGIN]: 'auto.function.sveltekit',
              'http.request.method': 'GET',
              'http.route': '/api/users/:id',
              'mytracelight.description': 'GET /api/users/:id',
            },
            name: 'GET',
            onlyIfParent: true,
          },
          expect.any(Function),
        );
      });

      it('keeps the generic description if the route id is not available', () => {
        const wrappedRouteHandler = wrapServerRouteWithMyTraceLight(originalRouteHandler);

        wrappedRouteHandler({ ...getRequestEventMock(), route: undefined } as unknown as RequestEvent);

        expect(startSpanSpy).toHaveBeenCalledWith(
          {
            attributes: {
              [MYTRACELIGHT_OP]: 'function',
              'code.function.name': 'GET',
              [MYTRACELIGHT_ORIGIN]: 'auto.function.sveltekit',
              'http.request.method': 'GET',
              'mytracelight.description': 'GET Server Route',
            },
            name: 'GET',
            onlyIfParent: true,
          },
          expect.any(Function),
        );
      });
    });
  });

  const captureExceptionSpy = vi.spyOn(MyTraceLightCore, 'captureException');
  describe('captures server route errors', () => {
    it('captures and rethrows normal server route error', async () => {
      const error = new Error('Server Route Error');

      const wrappedRouteHandler = wrapServerRouteWithMyTraceLight(() => {
        throw error;
      });

      await expect(async () => {
        await wrappedRouteHandler(getRequestEventMock());
      }).rejects.toThrowError('Server Route Error');

      expect(captureExceptionSpy).toHaveBeenCalledWith(error, {
        mechanism: { type: 'auto.function.sveltekit.server_route', handled: false },
      });
    });

    it.each([500, 501, 599])('captures and rethrows %s error() calls', async status => {
      const wrappedRouteHandler = wrapServerRouteWithMyTraceLight(() => {
        error(status as NumericRange<400, 599>, `error(${status}) error`);
      });

      await expect(async () => {
        await wrappedRouteHandler(getRequestEventMock());
      }).rejects.toThrow();

      expect(captureExceptionSpy).toHaveBeenCalledWith(
        { body: { message: `error(${status}) error` }, status },
        {
          mechanism: {
            type: 'auto.function.sveltekit.server_route',
            handled: false,
          },
        },
      );
    });

    it.each([400, 401, 499])("doesn't capture but rethrows %s error() calls", async status => {
      const wrappedRouteHandler = wrapServerRouteWithMyTraceLight(() => {
        error(status as NumericRange<400, 599>, `error(${status}) error`);
      });

      await expect(async () => {
        await wrappedRouteHandler(getRequestEventMock());
      }).rejects.toThrow();

      expect(captureExceptionSpy).not.toHaveBeenCalled();
    });

    it.each([300, 301, 308])("doesn't capture redirect(%s) calls", async status => {
      const wrappedRouteHandler = wrapServerRouteWithMyTraceLight(() => {
        redirect(status as NumericRange<300, 308>, '/redirect');
      });

      await expect(async () => {
        await wrappedRouteHandler(getRequestEventMock());
      }).rejects.toThrow();

      expect(captureExceptionSpy).not.toHaveBeenCalled();
    });
  });
});
