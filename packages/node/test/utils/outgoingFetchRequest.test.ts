import type { MockedFunction } from 'vitest';
import { describe, beforeEach, vi, expect, it } from 'vitest';
import type { UndiciRequest } from '../../src/integrations/node-fetch/types';
import { addTracePropagationHeadersToFetchRequest } from '../../src/utils/outgoingFetchRequest';
import { LRUMap } from '@mytracelight/core';
import * as MyTraceLightCore from '@mytracelight/core';

const mockedGetTraceData: MockedFunction<() => ReturnType<typeof MyTraceLightCore.getTraceData>> = vi.hoisted(() =>
  vi.fn(() => ({
    'mytracelight-trace': 'trace_id_1-span_id_1-1',
    baggage: 'mytracelight-trace_id=trace_id_1,mytracelight-sampled=true,mytracelight-environment=staging',
  })),
);

const mockedClientGetOptions: MockedFunction<() => Partial<MyTraceLightCore.ClientOptions>> = vi.hoisted(() =>
  vi.fn(() => ({
    tracePropagationTargets: ['https://example.com'],
    propagateTraceparent: true,
  })),
);

vi.mock('@mytracelight/core', async () => {
  const actual = await vi.importActual('@mytracelight/core');
  return {
    ...actual,
    getClient: vi.fn(() => ({
      getOptions: mockedClientGetOptions,
    })),
    shouldPropagateTraceForUrl: () => true,
    getTraceData: mockedGetTraceData,
  };
});

describe('addTracePropagationHeadersToFetchRequest', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("doesn't add headers if shouldPropagateTraceForUrl returns false", () => {
    vi.spyOn(MyTraceLightCore, 'shouldPropagateTraceForUrl').mockReturnValueOnce(false);

    const request = {
      headers: [] as string[],
      origin: 'https://some-service.com',
      path: '/api/test',
    } as UndiciRequest;

    addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

    expect(request.headers).toEqual([]);
  });

  describe('when headers are an array', () => {
    it('adds mytracelight-trace and baggage headers to request', () => {
      const request = {
        headers: [] as string[],
        origin: 'https://some-service.com',
        path: '/api/test',
      } as UndiciRequest;

      addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

      expect(request.headers).toEqual([
        'mytracelight-trace',
        'trace_id_1-span_id_1-1',
        'baggage',
        'mytracelight-trace_id=trace_id_1,mytracelight-sampled=true,mytracelight-environment=staging',
      ]);
    });

    it('adds mytracelight-trace, baggage and traceparent headers to request', () => {
      mockedGetTraceData.mockReturnValueOnce({
        'mytracelight-trace': 'trace_id_1-span_id_1-1',
        baggage: 'mytracelight-trace_id=trace_id_1,mytracelight-sampled=true,mytracelight-environment=staging',
        traceparent: '00-trace_id_1-span_id_1-01',
      });

      const request = {
        headers: [] as string[],
        origin: 'https://some-service.com',
        path: '/api/test',
      } as UndiciRequest;

      addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

      expect(request.headers).toEqual([
        'mytracelight-trace',
        'trace_id_1-span_id_1-1',
        'traceparent',
        '00-trace_id_1-span_id_1-01',
        'baggage',
        'mytracelight-trace_id=trace_id_1,mytracelight-sampled=true,mytracelight-environment=staging',
      ]);
    });

    it('preserves non-mytracelight entries in existing baggage header', () => {
      const request = {
        headers: ['baggage', 'other=entry,not=mytracelight'],
        origin: 'https://some-service.com',
        path: '/api/test',
      } as UndiciRequest;

      addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

      expect(request.headers).toEqual([
        'baggage',
        'other=entry,not=mytracelight,mytracelight-trace_id=trace_id_1,mytracelight-sampled=true,mytracelight-environment=staging',
        'mytracelight-trace',
        'trace_id_1-span_id_1-1',
      ]);
    });

    it('preserves pre-existing traceparent header', () => {
      mockedGetTraceData.mockReturnValueOnce({
        'mytracelight-trace': 'trace_id_1-span_id_1-1',
        baggage: 'mytracelight-trace_id=trace_id_1,mytracelight-sampled=true,mytracelight-environment=staging',
        traceparent: '00-trace_id_1-span_id_1-01',
      });

      const request = {
        headers: ['traceparent', '00-some-other-trace_id-span_id_x-01'],
        origin: 'https://some-service.com',
        path: '/api/test',
      } as UndiciRequest;

      addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

      expect(request.headers).toEqual([
        'traceparent',
        '00-some-other-trace_id-span_id_x-01',
        'mytracelight-trace',
        'trace_id_1-span_id_1-1',
        'baggage',
        'mytracelight-trace_id=trace_id_1,mytracelight-sampled=true,mytracelight-environment=staging',
      ]);
    });

    describe('when mytracelight-trace is already set', () => {
      it("preserves original mytracelight-trace header doesn't add baggage", () => {
        const request = {
          headers: ['mytracelight-trace', 'trace_id_2-span_id_2-1'],
          origin: 'https://some-service.com',
          path: '/api/test',
        } as UndiciRequest;

        addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

        expect(request.headers).toEqual(['mytracelight-trace', 'trace_id_2-span_id_2-1']);
      });

      it('preserves original baggage header', () => {
        const request = {
          headers: [
            'mytracelight-trace',
            'trace_id_2-span_id_2-1',
            'baggage',
            'mytracelight-trace_id=trace_id_2,mytracelight-sampled=true,mytracelight-environment=staging',
          ],
          origin: 'https://some-service.com',
          path: '/api/test',
        } as UndiciRequest;

        addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

        expect(request.headers).toEqual([
          'mytracelight-trace',
          'trace_id_2-span_id_2-1',
          'baggage',
          'mytracelight-trace_id=trace_id_2,mytracelight-sampled=true,mytracelight-environment=staging',
        ]);
      });

      it("doesn't add traceparent header even if propagateTraceparent is true", () => {
        mockedGetTraceData.mockReturnValueOnce({
          'mytracelight-trace': 'trace_id_2-span_id_2-1',
          baggage: 'mytracelight-trace_id=trace_id_2,mytracelight-sampled=true,mytracelight-environment=staging',
          traceparent: '00-trace_id_2-span_id_2-01',
        });

        const request = {
          headers: ['mytracelight-trace', 'trace_id_2-span_id_2-1'],
          origin: 'https://some-service.com',
          path: '/api/test',
        } as UndiciRequest;

        addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

        expect(request.headers).toEqual(['mytracelight-trace', 'trace_id_2-span_id_2-1']);
      });
    });

    describe('pre-existing header deduplication', () => {
      it('deduplicates mytracelight-trace and baggage headers', () => {
        const request = {
          headers: [
            'mytracelight-trace',
            'user-trace_id-xyz-1',
            'baggage',
            'mytracelight-trace_id=user-trace_id-xyz-1,mytracelight-sampled=true,mytracelight-environment=user',
            'mytracelight-trace',
            'undici-trace_id-abc-1',
            'baggage',
            'mytracelight-trace_id=undici-trace_id-abc-1,mytracelight-sampled=true,mytracelight-environment=undici',
          ],
          origin: 'https://some-service.com',
          path: '/api/test',
        } as UndiciRequest;

        addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

        expect(request.headers).toEqual([
          'mytracelight-trace',
          'user-trace_id-xyz-1',
          'baggage',
          'mytracelight-trace_id=user-trace_id-xyz-1,mytracelight-sampled=true,mytracelight-environment=user',
        ]);
      });

      it('deduplicates traceparent headers if propagateTraceparent is true', () => {
        mockedClientGetOptions.mockReturnValueOnce({
          tracePropagationTargets: ['https://example.com'],
          propagateTraceparent: true,
        });

        const request = {
          headers: [
            'mytracelight-trace',
            'user-trace_id-xyz-1',
            'baggage',
            'mytracelight-trace_id=user-trace_id-xyz-1,mytracelight-sampled=true,mytracelight-environment=user',
            'traceparent',
            '00-user-trace_id-xyz-1-01',
            'mytracelight-trace',
            'undici-trace_id-abc-1',
            'baggage',
            'mytracelight-trace_id=undici-trace_id-abc-1,mytracelight-sampled=true,mytracelight-environment=undici',
            'traceparent',
            '00-undici-trace_id-abc-1-01',
          ],
          origin: 'https://some-service.com',
          path: '/api/test',
        } as UndiciRequest;

        addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

        expect(request.headers).toEqual([
          'mytracelight-trace',
          'user-trace_id-xyz-1',
          'baggage',
          'mytracelight-trace_id=user-trace_id-xyz-1,mytracelight-sampled=true,mytracelight-environment=user',
          'traceparent',
          '00-user-trace_id-xyz-1-01',
        ]);
      });

      // admittedly an unrealistic edge case but doesn't hurt to test it
      it("doesn't crash with incomplete headers array", () => {
        const request = {
          headers: [
            'mytracelight-trace',
            'user-trace_id-xyz-1',
            'baggage',
            'mytracelight-trace_id=user-trace_id-xyz-1,mytracelight-sampled=true,mytracelight-environment=user',
            'mytracelight-trace',
            'undici-trace_id-abc-1',
            'baggage',
            'mytracelight-trace_id=undici-trace_id-abc-1,mytracelight-sampled=true,mytracelight-environment=undici',
            'baggage', // only the key, no value
          ],
          origin: 'https://some-service.com',
          path: '/api/test',
        } as UndiciRequest;

        addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

        expect(request.headers).toEqual([
          'mytracelight-trace',
          'user-trace_id-xyz-1',
          'baggage',
          'mytracelight-trace_id=user-trace_id-xyz-1,mytracelight-sampled=true,mytracelight-environment=user',
        ]);
      });

      it('dedupes multiple baggage headers with mytracelight- values keeps non-mytracelight values around', () => {
        const request = {
          headers: [
            'mytracelight-trace',
            'user-trace_id-xyz-1',
            'baggage',
            'user-added=value,another=one',
            'baggage',
            'yet-another=value,another=two',
            'mytracelight-trace',
            'undici-trace_id-abc-1',
            'baggage',
            'mytracelight-trace_id=undici-trace_id-abc-1,mytracelight-sampled=true,mytracelight-environment=undici,',
          ],
          origin: 'https://some-service.com',
          path: '/api/test',
        } as UndiciRequest;

        addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

        expect(request.headers).toEqual([
          'mytracelight-trace',
          'user-trace_id-xyz-1',
          'baggage',
          'mytracelight-trace_id=undici-trace_id-abc-1,mytracelight-sampled=true,mytracelight-environment=undici,yet-another=value,another=two,user-added=value',
        ]);
      });

      it('dedupes multiple baggage headers keeps non-mytracelight values around', () => {
        const request = {
          headers: ['baggage', 'user-added=value,another=one', 'baggage', 'yet-another=value,another=two'],
          origin: 'https://some-service.com',
          path: '/api/test',
        } as UndiciRequest;

        addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

        expect(request.headers).toEqual([
          'baggage',
          'yet-another=value,another=two,user-added=value,mytracelight-trace_id=trace_id_1,mytracelight-sampled=true,mytracelight-environment=staging',
          'mytracelight-trace',
          'trace_id_1-span_id_1-1',
        ]);
      });
    });

    it('doesn\'t mistake a header value with "mytracelight-trace" for a mytracelight-trace header', () => {
      const request = {
        headers: ['x-allow-header', 'mytracelight-trace'],
        origin: 'https://some-service.com',
        path: '/api/test',
      } as UndiciRequest;

      addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

      expect(request.headers).toEqual([
        'x-allow-header',
        'mytracelight-trace',
        'mytracelight-trace',
        'trace_id_1-span_id_1-1',
        'baggage',
        'mytracelight-trace_id=trace_id_1,mytracelight-sampled=true,mytracelight-environment=staging',
      ]);
    });

    it('doesn\'t mistake a header value with "baggage" for a mytracelight-trace header', () => {
      const request = {
        headers: ['x-allow-header', 'baggage'],
        origin: 'https://some-service.com',
        path: '/api/test',
      } as UndiciRequest;

      addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

      expect(request.headers).toEqual([
        'x-allow-header',
        'baggage',
        'mytracelight-trace',
        'trace_id_1-span_id_1-1',
        'baggage',
        'mytracelight-trace_id=trace_id_1,mytracelight-sampled=true,mytracelight-environment=staging',
      ]);
    });
  });

  describe('when headers are a string', () => {
    it('adds mytracelight-trace and baggage headers to request', () => {
      const request = {
        headers: '',
        origin: 'https://some-service.com',
        path: '/api/test',
      } as UndiciRequest;

      addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

      expect(request.headers).toBe(
        'mytracelight-trace: trace_id_1-span_id_1-1\r\n' +
          'baggage: mytracelight-trace_id=trace_id_1,mytracelight-sampled=true,mytracelight-environment=staging\r\n',
      );
    });

    describe('when mytracelight-trace is already set', () => {
      it("preserves original mytracelight-trace header doesn't add baggage", () => {
        const request = {
          headers: 'mytracelight-trace: trace_id_2-span_id_2-1\r\n',
          origin: 'https://some-service.com',
          path: '/api/test',
        } as UndiciRequest;

        addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

        expect(request.headers).toBe('mytracelight-trace: trace_id_2-span_id_2-1\r\n');
      });

      it('preserves the original baggage header', () => {
        const request = {
          headers:
            'mytracelight-trace: trace_id_2-span_id_2-1\r\n' +
            'baggage: mytracelight-trace_id=trace_id_2,mytracelight-sampled=true,mytracelight-environment=staging\r\n',
          origin: 'https://some-service.com',
          path: '/api/test',
        } as UndiciRequest;

        addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

        expect(request.headers).toBe(
          'mytracelight-trace: trace_id_2-span_id_2-1\r\n' +
            'baggage: mytracelight-trace_id=trace_id_2,mytracelight-sampled=true,mytracelight-environment=staging\r\n',
        );
      });
    });

    describe('pre-existing header deduplication', () => {
      it('deduplicates mytracelight-trace and baggage headers', () => {
        const request = {
          headers:
            'mytracelight-trace: user-trace_id-xyz-1\r\n' +
            'baggage: mytracelight-trace_id=user-trace_id,mytracelight-sampled=true,mytracelight-environment=user\r\n' +
            'mytracelight-trace: undici-trace_id-abc-1\r\n' +
            'baggage: mytracelight-trace_id=undici-trace_id-abc-1,mytracelight-sampled=true,mytracelight-environment=undici\r\n',
          origin: 'https://some-service.com',
          path: '/api/test',
        } as UndiciRequest;

        addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

        expect(request.headers).toBe(
          'mytracelight-trace: user-trace_id-xyz-1\r\n' +
            'baggage: mytracelight-trace_id=user-trace_id,mytracelight-sampled=true,mytracelight-environment=user\r\n',
        );
      });

      it("doesn't crash with incomplete headers string", () => {
        const request = {
          headers:
            'mytracelight-trace: user-trace_id-xyz-1\r\n' +
            'baggage: mytracelight-trace_id=user-trace_id,mytracelight-sampled=true,mytracelight-environment=user\r\n' +
            'mytracelight-trace: undici-trace_id-abc-1\r\n' +
            'baggage: mytracelight-trace_id=undici-trace_id-abc-1,mytracelight-sampled=true,mytracelight-environment=undici\r\n' +
            'baggage: \r\n',
          origin: 'https://some-service.com',
          path: '/api/test',
        } as UndiciRequest;

        addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

        expect(request.headers).toBe(
          'mytracelight-trace: user-trace_id-xyz-1\r\n' +
            'baggage: mytracelight-trace_id=user-trace_id,mytracelight-sampled=true,mytracelight-environment=user\r\n',
        );
      });
    });

    it("doesn't dedupe nearly-mytracelight-tracing headers", () => {
      const request = {
        headers:
          'mytracelight-trace: user-trace_id-xyz-1\r\n' +
          'baggage: mytracelight-trace_id=user-trace_id,mytracelight-sampled=true,mytracelight-environment=user\r\n' +
          'x-mytracelight-trace: custom-trace_id-abc-1\r\n' +
          'x-baggage: mytracelight-trace_id=undici-trace_id-abc-1,mytracelight-sampled=true,mytracelight-environment=undici\r\n',
        origin: 'https://some-service.com',
        path: '/api/test',
      } as UndiciRequest;

      addTracePropagationHeadersToFetchRequest(request, new LRUMap<string, boolean>(100));

      expect(request.headers).toBe(
        'mytracelight-trace: user-trace_id-xyz-1\r\n' +
          'baggage: mytracelight-trace_id=user-trace_id,mytracelight-sampled=true,mytracelight-environment=user\r\n' +
          'x-mytracelight-trace: custom-trace_id-abc-1\r\n' +
          'x-baggage: mytracelight-trace_id=undici-trace_id-abc-1,mytracelight-sampled=true,mytracelight-environment=undici\r\n',
      );
    });
  });
});
