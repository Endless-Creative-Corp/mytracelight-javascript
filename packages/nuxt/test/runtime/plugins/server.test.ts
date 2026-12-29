import { getTraceMetaTags } from '@mytracelight/core';
import { afterEach, describe, expect, it, type Mock, vi } from 'vitest';
import { addMyTraceLightTracingMetaTags } from '../../../src/runtime/utils';

vi.mock(import('@mytracelight/core'), async importOriginal => {
  const mod = await importOriginal();
  return {
    ...mod,
    getTraceMetaTags: vi.fn(),
  };
});

describe('addMyTraceLightTracingMetaTags', () => {
  afterEach(() => {
    vi.resetAllMocks();
  });

  it('should add meta tags to the head array', () => {
    const mockMetaTags = [
      '<meta name="mytracelight-trace" content="12345678901234567890123456789012-1234567890123456-1"/>',
      '<meta name="baggage" content="mytracelight-environment=production"/>',
    ].join('\n');

    // return value is mocked here as return values of `getTraceMetaTags` are tested separately (in @mytracelight/core)
    (getTraceMetaTags as Mock).mockReturnValue(mockMetaTags);

    const head: string[] = [];
    addMyTraceLightTracingMetaTags(head);

    expect(head).toContain(mockMetaTags);
  });

  it('should handle empty meta tags', () => {
    (getTraceMetaTags as Mock).mockReturnValue('');

    const head: string[] = [];
    addMyTraceLightTracingMetaTags(head);

    expect(head).toHaveLength(0);
  });
});
