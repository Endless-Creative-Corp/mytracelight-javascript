import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getCloudflareExecutionContext,
  getTracePropagationData,
  setCloudflareExecutionContextFallback,
} from '../../src/server-common/utils';

const MOCK_REQUEST_EVENT: any = {
  request: {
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

describe('getTracePropagationData', () => {
  it('returns mytracelightTrace & baggage strings if both are available', () => {
    const event: any = MOCK_REQUEST_EVENT;

    const { mytracelightTrace, baggage } = getTracePropagationData(event);

    expect(mytracelightTrace).toEqual('1234567890abcdef1234567890abcdef-1234567890abcdef-1');
    expect(baggage?.split(',').sort()).toEqual([
      'mytracelight-environment=production',
      'mytracelight-public_key=dogsarebadatkeepingsecrets',
      'mytracelight-release=1.0.0',
      'mytracelight-sample_rate=1',
      'mytracelight-trace_id=1234567890abcdef1234567890abcdef',
      'mytracelight-transaction=dogpark',
    ]);
  });

  it('returns empty if the necessary header is not available', () => {
    const event: any = { request: { headers: { get: () => undefined } } };
    const { mytracelightTrace, baggage } = getTracePropagationData(event);

    expect(mytracelightTrace).toBe('');
    expect(baggage).toBeUndefined();
  });
});

describe('getCloudflareExecutionContext', () => {
  afterEach(() => {
    setCloudflareExecutionContextFallback(undefined);
  });

  it.each([
    ['context', 'adapter-cloudflare <= 7'],
    ['ctx', 'adapter-cloudflare 8'],
  ])('reads platform.%s (%s)', platformKey => {
    const ctx = { waitUntil: vi.fn() };

    expect(getCloudflareExecutionContext({ [platformKey]: ctx })).toBe(ctx);
  });

  it('returns undefined without a platform and without a registered fallback', () => {
    expect(getCloudflareExecutionContext(undefined)).toBeUndefined();
    expect(getCloudflareExecutionContext({})).toBeUndefined();
  });

  // `adapter-cloudflare` >= 8.0.0-next.7 passes no `platform` object at all
  it('falls back to the registered provider when the platform carries no execution context', () => {
    const fallbackCtx = { waitUntil: vi.fn() };
    setCloudflareExecutionContextFallback(() => fallbackCtx);

    expect(getCloudflareExecutionContext(undefined)).toBe(fallbackCtx);
    expect(getCloudflareExecutionContext({})).toBe(fallbackCtx);
  });

  it('prefers the execution context on the platform over the fallback', () => {
    const ctx = { waitUntil: vi.fn() };
    setCloudflareExecutionContextFallback(() => ({ waitUntil: vi.fn() }));

    expect(getCloudflareExecutionContext({ ctx })).toBe(ctx);
  });
});
