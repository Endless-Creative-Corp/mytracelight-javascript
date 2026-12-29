import {
  MYTRACELIGHT_SEGMENT_NAME_SOURCE,
  MYTRACELIGHT_OP,
  MYTRACELIGHT_ORIGIN,
  URL_PATH,
} from '@mytracelight/conventions/attributes';
import type { Client, Event } from '@mytracelight/core';
import * as MyTraceLightCore from '@mytracelight/core';
import { NodeClient, setCurrentClient } from '@mytracelight/node';
import type { Load, ServerLoad } from '@sveltejs/kit';
import { error, redirect } from '@sveltejs/kit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { wrapLoadWithMyTraceLight, wrapServerLoadWithMyTraceLight } from '../../src/server-common/load';
import { createTrackedLoadEvent, getDefaultNodeClientOptions } from '../utils';

const mockCaptureException = vi.spyOn(MyTraceLightCore, 'captureException').mockImplementation(() => 'xx');

const mockStartSpan = vi.fn();

vi.mock('@mytracelight/core', async () => {
  const original = (await vi.importActual('@mytracelight/core')) as any;
  return {
    ...original,
    startSpan: (...args: unknown[]) => {
      mockStartSpan(...args);
      return original.startSpan(...args);
    },
  };
});

function getById(_id?: string) {
  throw new Error('error');
}

function getLoadArgs() {
  return {
    params: { id: '123' },
    route: {
      id: '/users/[id]',
    },
    url: new URL('http://localhost:3000/users/123'),
  };
}

function getLoadArgsWithoutRoute() {
  return {
    params: { id: '123' },
    url: new URL('http://localhost:3000/users/123'),
  };
}

function getServerOnlyArgs() {
  return {
    ...getLoadArgs(),
    request: {
      method: 'GET',
      headers: {
        get: (key: string) => {
          if (key === 'mytracelight-trace') {
            return '1234567890abcdef1234567890abcdef-1234567890abcdef-1';
          }

          if (key === 'baggage') {
            return (
              'mytracelight-environment=production,mytracelight-release=1.0.0,mytracelight-transaction=dogpark,' +
              'mytracelight-public_key=dogsarebadatkeepingsecrets,' +
              'mytracelight-trace_id=1234567890abcdef1234567890abcdef,mytracelight-sample_rate=1'
            );
          }

          return null;
        },
      },
    },
  };
}

afterEach(() => {
  mockCaptureException.mockClear();
  mockStartSpan.mockClear();
});

describe.each([
  ['wrapLoadWithMyTraceLight', wrapLoadWithMyTraceLight],
  ['wrapServerLoadWithMyTraceLight', wrapServerLoadWithMyTraceLight],
])('Common functionality of load wrappers (%s) ', (_, mytracelightLoadWrapperFn) => {
  it('calls captureException', async () => {
    async function load({ params }) {
      return {
        post: getById(params.id),
      };
    }

    const wrappedLoad = wrapLoadWithMyTraceLight(load);
    const res = wrappedLoad(getLoadArgs());
    await expect(res).rejects.toThrow();

    expect(mockCaptureException).toHaveBeenCalledTimes(1);
  });

  describe('with error() helper', () => {
    it.each([
      // [statusCode, timesCalled]
      [400, 0],
      [401, 0],
      [403, 0],
      [404, 0],
      [409, 0],
      [429, 0],
      [499, 0],
      [500, 1],
      [501, 1],
      [503, 1],
      [504, 1],
    ])('error with status code %s calls captureException %s times', async (code, times) => {
      async function load({ params }) {
        // @ts-expect-error - number is not assignable to NumericRange but that's fine here
        throw error(code, { message: params.id });
      }

      const wrappedLoad = wrapLoadWithMyTraceLight(load);
      const res = wrappedLoad(getLoadArgs());
      await expect(res).rejects.toThrow();

      expect(mockCaptureException).toHaveBeenCalledTimes(times);
    });
  });

  it("doesn't call captureException for thrown `Redirect`s", async () => {
    async function load(_params: any): Promise<ReturnType<Load>> {
      throw redirect(300, 'other/route');
    }

    const wrappedLoad = wrapLoadWithMyTraceLight(load);
    const res = wrappedLoad(getLoadArgs());
    await expect(res).rejects.toThrow();

    expect(mockCaptureException).not.toHaveBeenCalled();
  });

  it('adds an exception mechanism', async () => {
    async function load({ params }) {
      return {
        post: getById(params.id),
      };
    }

    const wrappedLoad = mytracelightLoadWrapperFn(load);
    const res = wrappedLoad(getServerOnlyArgs());
    await expect(res).rejects.toThrow();

    expect(mockCaptureException).toHaveBeenCalledTimes(1);
    expect(mockCaptureException).toHaveBeenCalledWith(expect.any(Error), {
      mechanism: { handled: false, type: 'auto.function.sveltekit.load' },
    });
  });
});
describe('wrapLoadWithMyTraceLight calls `startSpan`', () => {
  async function load({ params }): Promise<ReturnType<Load>> {
    return {
      post: params.id,
    };
  }

  it('with the context of the universal load function', async () => {
    const wrappedLoad = wrapLoadWithMyTraceLight(load);
    await wrappedLoad(getLoadArgs());

    expect(mockStartSpan).toHaveBeenCalledTimes(1);
    expect(mockStartSpan).toHaveBeenCalledWith(
      {
        attributes: {
          [MYTRACELIGHT_OP]: 'function',
          'code.function.name': 'load',
          [MYTRACELIGHT_ORIGIN]: 'auto.function.sveltekit',
          [MYTRACELIGHT_SEGMENT_NAME_SOURCE]: 'route',
          'url.path': '/users/123',
          'http.route': '/users/[id]',
        },
        name: '/users/[id]',
      },
      expect.any(Function),
    );
  });

  it('falls back to the raw url if `event.route.id` is not available', async () => {
    const wrappedLoad = wrapLoadWithMyTraceLight(load);
    await wrappedLoad(getLoadArgsWithoutRoute());

    expect(mockStartSpan).toHaveBeenCalledTimes(1);
    expect(mockStartSpan).toHaveBeenCalledWith(
      {
        attributes: {
          [MYTRACELIGHT_OP]: 'function',
          'code.function.name': 'load',
          [MYTRACELIGHT_ORIGIN]: 'auto.function.sveltekit',
          [MYTRACELIGHT_SEGMENT_NAME_SOURCE]: 'url',
          'url.path': '/users/123',
        },
        name: '/users/123',
      },
      expect.any(Function),
    );
  });

  it("doesn't wrap load more than once if the wrapper was applied multiple times", async () => {
    const wrappedLoad = wrapLoadWithMyTraceLight(wrapLoadWithMyTraceLight(wrapLoadWithMyTraceLight(load)));
    await wrappedLoad(getLoadArgs());

    expect(mockStartSpan).toHaveBeenCalledTimes(1);
  });
});

describe('wrapServerLoadWithMyTraceLight calls `startSpan`', () => {
  async function serverLoad({ params }): Promise<ReturnType<ServerLoad>> {
    return {
      post: params.id,
    };
  }

  beforeEach(() => {
    MyTraceLightCore.getMainCarrier().__MYTRACELIGHT__ = undefined;
  });

  let client: NodeClient;

  let txnEvents: Event[] = [];

  beforeEach(() => {
    txnEvents = [];

    const options = getDefaultNodeClientOptions({
      tracesSampleRate: 1.0,
      beforeSendTransaction: evt => {
        txnEvents.push(evt);
        return evt;
      },
      dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
      release: '8.0.0',
      debug: true,
    });

    client = new NodeClient(options);
    setCurrentClient(client);
    client.init();

    mockCaptureException.mockClear();
  });

  it('falls back to the raw url if `event.route.id` is not available', async () => {
    const event = getServerOnlyArgs();
    // @ts-expect-error - this is fine (just tests here)
    delete event.route;
    const wrappedLoad = wrapServerLoadWithMyTraceLight(serverLoad);
    await wrappedLoad(event);

    await client.flush();

    expect(txnEvents).toHaveLength(1);
    const transaction = txnEvents[0];

    expect(transaction.contexts?.trace).toEqual({
      data: {
        [MYTRACELIGHT_ORIGIN]: 'auto.function.sveltekit.server',
        [MYTRACELIGHT_SEGMENT_NAME_SOURCE]: 'url',
        [MYTRACELIGHT_OP]: 'function',
        'code.function.name': 'load',
        'http.request.method': 'GET',
        'url.path': '/users/123',
        'mytracelight.sample_rate': 1,
      },
      op: 'function',
      span_id: expect.stringMatching(/[a-f0-9]{16}/),
      trace_id: expect.stringMatching(/[a-f0-9]{32}/),
      origin: 'auto.function.sveltekit.server',
      status: 'ok',
    });
    expect(transaction.transaction).toEqual('/users/123');
  });

  it("doesn't wrap server load more than once if the wrapper was applied multiple times", async () => {
    const wrappedLoad = wrapServerLoadWithMyTraceLight(wrapServerLoadWithMyTraceLight(serverLoad));
    await wrappedLoad(getServerOnlyArgs());

    expect(mockStartSpan).toHaveBeenCalledTimes(1);
  });

  it("doesn't invoke the proxy set on `event.route`", async () => {
    const event = getServerOnlyArgs();

    // simulates SvelteKit adding a proxy to `event.route`
    // https://github.com/sveltejs/kit/blob/e133aba479fa9ba0e7f9e71512f5f937f0247e2c/packages/kit/src/runtime/server/page/load_data.js#L111C3-L124
    const proxyFn = vi.fn((target: { id: string }, key: string | symbol): any => {
      return target[key];
    });

    event.route = new Proxy(event.route, {
      get: proxyFn,
    });

    const wrappedLoad = wrapServerLoadWithMyTraceLight(serverLoad);
    await wrappedLoad(event);

    expect(mockStartSpan).toHaveBeenCalledTimes(1);
    expect(mockStartSpan).toHaveBeenCalledWith(
      expect.objectContaining({
        attributes: expect.objectContaining({
          [MYTRACELIGHT_OP]: 'function',
        }),
        name: '/users/[id]', // <-- this shows that the route was still accessed
      }),
      expect.any(Function),
    );

    expect(proxyFn).not.toHaveBeenCalled();
  });

  it('uses untrack when present (SvelteKit 2+) to get route id without triggering invalidation', async () => {
    const untrack = vi.fn(<T>(fn: () => T) => fn());
    const eventWithUntrack = {
      ...getServerOnlyArgs(),
      untrack,
    };

    const wrappedLoad = wrapServerLoadWithMyTraceLight(serverLoad);
    await wrappedLoad(eventWithUntrack);

    expect(untrack).toHaveBeenCalledTimes(2);
    expect(mockStartSpan).toHaveBeenCalledWith(
      expect.objectContaining({
        name: '/users/[id]',
        attributes: expect.objectContaining({
          [MYTRACELIGHT_SEGMENT_NAME_SOURCE]: 'route',
        }),
      }),
      expect.any(Function),
    );
  });
});

describe.each([
  ['wrapLoadWithMyTraceLight', wrapLoadWithMyTraceLight],
  ['wrapServerLoadWithMyTraceLight', wrapServerLoadWithMyTraceLight],
])('%s with untrack (SvelteKit 2+)', (_, mytracelightLoadWrapperFn) => {
  it("doesn't add route or url dependencies to the load function", async () => {
    const { event, trackedReads } = createTrackedLoadEvent(getServerOnlyArgs());

    const wrappedLoad = mytracelightLoadWrapperFn(() => ({}));
    await wrappedLoad(event);

    expect(trackedReads).toEqual([]);
    expect(mockStartSpan).toHaveBeenCalledWith(
      expect.objectContaining({
        name: '/users/[id]',
        attributes: expect.objectContaining({ [URL_PATH]: '/users/123' }),
      }),
      expect.any(Function),
    );
  });

  it('still tracks url reads made by the load function itself', async () => {
    const { event, trackedReads } = createTrackedLoadEvent(getServerOnlyArgs());

    const wrappedLoad = mytracelightLoadWrapperFn(({ url }: { url: URL }) => ({ path: url.pathname }));
    await wrappedLoad(event);

    expect(trackedReads).toEqual(['url.pathname']);
  });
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

  async function load({ params }): Promise<ReturnType<Load>> {
    return { post: params.id };
  }

  it('names the universal load span after the load function and keeps the route in the description', async () => {
    const wrappedLoad = wrapLoadWithMyTraceLight(load);
    await wrappedLoad(getLoadArgs());

    expect(mockStartSpan).toHaveBeenCalledWith(
      {
        attributes: {
          [MYTRACELIGHT_OP]: 'function',
          'code.function.name': 'load',
          [MYTRACELIGHT_ORIGIN]: 'auto.function.sveltekit',
          [MYTRACELIGHT_SEGMENT_NAME_SOURCE]: 'route',
          'url.path': '/users/123',
          'http.route': '/users/[id]',
          'mytracelight.description': '/users/[id]',
        },
        name: 'load',
      },
      expect.any(Function),
    );
  });

  it('keeps the raw url as description if `event.route.id` is not available', async () => {
    const wrappedLoad = wrapLoadWithMyTraceLight(load);
    await wrappedLoad(getLoadArgsWithoutRoute());

    expect(mockStartSpan).toHaveBeenCalledWith(
      {
        attributes: {
          [MYTRACELIGHT_OP]: 'function',
          'code.function.name': 'load',
          [MYTRACELIGHT_ORIGIN]: 'auto.function.sveltekit',
          [MYTRACELIGHT_SEGMENT_NAME_SOURCE]: 'url',
          'url.path': '/users/123',
          'mytracelight.description': '/users/123',
        },
        name: 'load',
      },
      expect.any(Function),
    );
  });

  it('names the server load span after the load function and keeps the route in the description', async () => {
    const wrappedLoad = wrapServerLoadWithMyTraceLight(load);
    await wrappedLoad(getServerOnlyArgs());

    expect(mockStartSpan).toHaveBeenCalledWith(
      {
        attributes: {
          [MYTRACELIGHT_OP]: 'function',
          'code.function.name': 'load',
          [MYTRACELIGHT_ORIGIN]: 'auto.function.sveltekit.server',
          [MYTRACELIGHT_SEGMENT_NAME_SOURCE]: 'route',
          'http.request.method': 'GET',
          'url.path': '/users/123',
          'http.route': '/users/[id]',
          'mytracelight.description': '/users/[id]',
        },
        name: 'load',
      },
      expect.any(Function),
    );
  });
});
