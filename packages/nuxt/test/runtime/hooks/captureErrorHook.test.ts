import * as MyTraceLightCore from '@mytracelight/core';
import * as MyTraceLightCoreServer from '@mytracelight/core/server';
import { createError, H3Error } from 'h3';
import { HTTPError } from 'nitro/h3';
import type { CapturedErrorContext } from 'nitropack/types';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mytracelightCaptureErrorHook } from '../../../src/runtime/hooks/captureErrorHook';

vi.mock('@mytracelight/core', async importOriginal => {
  const mod = await importOriginal();
  return {
    ...(mod as any),
    captureException: vi.fn(),
    getClient: vi.fn(),
  };
});

vi.mock('@mytracelight/core/server', async importOriginal => {
  const mod = await importOriginal();
  return {
    ...(mod as any),
    flushIfServerless: vi.fn(),
  };
});

vi.mock('../../../src/runtime/utils', async importOriginal => ({
  ...(await importOriginal()),
  extractErrorContext: vi.fn(() => ({ test: 'context' })),
}));

// Nuxt 3/4 run Nitro v2 on h3 v1, Nuxt 5 runs Nitro v3 on h3 v2. The two majors differ in both the
// error class the hook sees and the shape of the event it reads the request from.
const h3Majors = [
  {
    name: 'h3 v1 (Nitro v2)',
    httpError: (message: string, statusCode: number): Error => {
      const error = new H3Error(message);
      error.statusCode = statusCode;
      return error;
    },
    // Wraps a thrown error as the h3 v1 adapters do when it is not an `H3Error`
    wrapThrownError: (thrown: Error): Error => {
      const error = createError(thrown);
      error.unhandled = true;
      return error;
    },
    event: { method: 'GET', path: '/users/42?include=profile' },
  },
  {
    name: 'h3 v2 (Nitro v3)',
    httpError: (message: string, statusCode: number): Error => new HTTPError({ message, status: statusCode }),
    // Wraps a thrown error as h3 v2's `prepareResponse` does when it is not an `HTTPError`
    wrapThrownError: (thrown: Error): Error => Object.assign(new HTTPError(thrown), { unhandled: true }),
    event: {
      req: new Request('http://localhost/users/42?include=profile'),
      url: new URL('http://localhost/users/42?include=profile'),
    },
  },
];

// The two classes disagree on what the constructor puts on `cause` (h3 v2 stores the whole details
// object), so it is set directly: what is under test is how the hook reads `cause`, not h3.
function withCause(error: Error, cause: unknown): Error {
  return Object.defineProperty(error, 'cause', { value: cause, configurable: true });
}

/** The transaction name that the next captured event gets from the scope that is current during the capture. */
function recordTransactionNameOfNextCapture(): Array<string | undefined> {
  const transactionNames: Array<string | undefined> = [];
  vi.mocked(MyTraceLightCore.captureException).mockImplementationOnce(() => {
    transactionNames.push(MyTraceLightCore.getCurrentScope().getScopeData().transactionName);
    return '4c79f60c11214eb38604f4ae0781bfb2';
  });
  return transactionNames;
}

describe.each(h3Majors)('mytracelightCaptureErrorHook - $name', ({ httpError, wrapThrownError, event }) => {
  const mockErrorContext = { event } as unknown as CapturedErrorContext;

  beforeEach(() => {
    vi.clearAllMocks();
    (MyTraceLightCore.getClient as any).mockReturnValue({
      getOptions: () => ({}),
    });
    (MyTraceLightCoreServer.flushIfServerless as any).mockResolvedValue(undefined);
  });

  it('should capture regular errors', async () => {
    const error = new Error('Test error');

    await mytracelightCaptureErrorHook(error, mockErrorContext);

    expect(MyTraceLightCore.captureException).toHaveBeenCalledWith(
      error,
      expect.objectContaining({
        mechanism: { handled: false, type: 'auto.function.nuxt.nitro' },
      }),
    );
  });

  it('names the captured event after the request method and path, without the query string', async () => {
    const transactionNames = recordTransactionNameOfNextCapture();

    await mytracelightCaptureErrorHook(new Error('Test error'), mockErrorContext);

    expect(transactionNames).toEqual(['GET /users/42']);
  });

  it('leaves the transaction name of the current scope unchanged', async () => {
    await mytracelightCaptureErrorHook(new Error('Test error'), mockErrorContext);

    expect(MyTraceLightCore.getCurrentScope().getScopeData().transactionName).toBeUndefined();
  });

  it('should skip HTTP errors with 4xx status codes', async () => {
    await mytracelightCaptureErrorHook(httpError('Not found', 404), mockErrorContext);

    expect(MyTraceLightCore.captureException).not.toHaveBeenCalled();
  });

  it('should skip HTTP errors with 3xx status codes', async () => {
    await mytracelightCaptureErrorHook(httpError('Redirect', 302), mockErrorContext);

    expect(MyTraceLightCore.captureException).not.toHaveBeenCalled();
  });

  it('captures a thrown 4xx error that h3 wraps and marks as unhandled', async () => {
    const error = wrapThrownError(Object.assign(new Error('Upstream API returned 401'), { statusCode: 401 }));

    await mytracelightCaptureErrorHook(error, mockErrorContext);

    expect(MyTraceLightCore.captureException).toHaveBeenCalledWith(error, {
      captureContext: { contexts: { nuxt: { test: 'context' } } },
      mechanism: { handled: false, type: 'auto.function.nuxt.nitro' },
    });
  });

  it('should capture HTTP errors with 5xx status codes', async () => {
    const error = httpError('Server error', 500);

    await mytracelightCaptureErrorHook(error, mockErrorContext);

    expect(MyTraceLightCore.captureException).toHaveBeenCalledWith(
      error,
      expect.objectContaining({
        mechanism: { handled: false, type: 'auto.function.nuxt.nitro' },
      }),
    );
  });

  it('should skip HTTP errors when cause has __mytracelight_captured__ flag', async () => {
    const originalError = new Error('Original error');
    // Mark the original error as already captured by middleware
    Object.defineProperty(originalError, '__mytracelight_captured__', {
      value: true,
      enumerable: false,
    });

    await mytracelightCaptureErrorHook(withCause(httpError('Wrapped error', 500), originalError), mockErrorContext);

    expect(MyTraceLightCore.captureException).not.toHaveBeenCalled();
  });

  it('should capture HTTP errors when cause does not have __mytracelight_captured__ flag', async () => {
    const error = withCause(httpError('Wrapped error', 500), new Error('Original error'));

    await mytracelightCaptureErrorHook(error, mockErrorContext);

    expect(MyTraceLightCore.captureException).toHaveBeenCalledWith(
      error,
      expect.objectContaining({
        mechanism: { handled: false, type: 'auto.function.nuxt.nitro' },
      }),
    );
  });

  it('should capture HTTP errors when cause is not an object', async () => {
    const error = withCause(httpError('Error with string cause', 500), 'string cause');

    await mytracelightCaptureErrorHook(error, mockErrorContext);

    expect(MyTraceLightCore.captureException).toHaveBeenCalledWith(
      error,
      expect.objectContaining({
        mechanism: { handled: false, type: 'auto.function.nuxt.nitro' },
      }),
    );
  });

  it('should capture HTTP errors when there is no cause', async () => {
    const error = httpError('Error without cause', 500);

    await mytracelightCaptureErrorHook(error, mockErrorContext);

    expect(MyTraceLightCore.captureException).toHaveBeenCalledWith(
      error,
      expect.objectContaining({
        mechanism: { handled: false, type: 'auto.function.nuxt.nitro' },
      }),
    );
  });

  it('should skip when enableNitroErrorHandler is false', async () => {
    (MyTraceLightCore.getClient as any).mockReturnValue({
      getOptions: () => ({ enableNitroErrorHandler: false }),
    });

    await mytracelightCaptureErrorHook(new Error('Test error'), mockErrorContext);

    expect(MyTraceLightCore.captureException).not.toHaveBeenCalled();
  });
});

describe('mytracelightCaptureErrorHook - request without a pathname', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (MyTraceLightCore.getClient as any).mockReturnValue({ getOptions: () => ({}) });
  });

  it('does not name the event when the h3 v1 path has only a query string', async () => {
    const transactionNames = recordTransactionNameOfNextCapture();
    const errorContext = { event: { method: 'GET', path: '?page=2' } } as unknown as CapturedErrorContext;

    await mytracelightCaptureErrorHook(new Error('Test error'), errorContext);

    expect(transactionNames).toEqual([undefined]);
  });
});

describe('mytracelightCaptureErrorHook - errors that only look like h3 errors', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (MyTraceLightCore.getClient as any).mockReturnValue({ getOptions: () => ({}) });
  });

  it('still reports a plain error that carries a 4xx `statusCode`', async () => {
    const error = Object.assign(new Error('Upstream API returned 404'), { statusCode: 404 });

    await mytracelightCaptureErrorHook(error, {} as CapturedErrorContext);

    expect(MyTraceLightCore.captureException).toHaveBeenCalledWith(error, expect.anything());
  });

  it('still reports a third-party `HTTPError` whose status lives on `response`', async () => {
    // The packages "ky" and "got" name their errors `HTTPError` but keep the status on `response`, not on the error
    const error = Object.assign(new Error('Request failed with status code 404'), {
      name: 'HTTPError',
      response: { status: 404 },
    });

    await mytracelightCaptureErrorHook(error, {} as CapturedErrorContext);

    expect(MyTraceLightCore.captureException).toHaveBeenCalledWith(error, expect.anything());
  });
});
