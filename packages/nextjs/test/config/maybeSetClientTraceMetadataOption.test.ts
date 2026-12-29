import { describe, expect, it } from 'vitest';
import type { NextConfigObject } from '../../src/config/types';
import { maybeSetClientTraceMetadataOption } from '../../src/config/withMyTraceLightConfig/getFinalConfigObjectUtils';

describe('maybeSetClientTraceMetadataOption', () => {
  it('adds baggage, mytracelight-trace, mytracelight-cache-origin, and mytracelight-render-start to clientTraceMetadata on supported Next.js versions', () => {
    const config: NextConfigObject = {};
    maybeSetClientTraceMetadataOption(config, '15.0.0');
    expect(config.experimental?.clientTraceMetadata).toEqual([
      'baggage',
      'mytracelight-trace',
      'mytracelight-cache-origin',
      'mytracelight-render-start',
    ]);
  });

  it('preserves user-provided clientTraceMetadata entries', () => {
    const config: NextConfigObject = { experimental: { clientTraceMetadata: ['my-custom-key'] } };
    maybeSetClientTraceMetadataOption(config, '15.0.0');
    expect(config.experimental?.clientTraceMetadata).toEqual([
      'baggage',
      'mytracelight-trace',
      'mytracelight-cache-origin',
      'mytracelight-render-start',
      'my-custom-key',
    ]);
  });

  it('enables trace meta tags when Cache Components is enabled', () => {
    // The server withholds the tags while it prerenders, see `nextMyTraceLightPropagator.ts`.
    const config: NextConfigObject = { cacheComponents: true };
    maybeSetClientTraceMetadataOption(config, '16.0.0');
    expect(config.experimental?.clientTraceMetadata).toEqual([
      'baggage',
      'mytracelight-trace',
      'mytracelight-cache-origin',
      'mytracelight-render-start',
    ]);
  });
});
