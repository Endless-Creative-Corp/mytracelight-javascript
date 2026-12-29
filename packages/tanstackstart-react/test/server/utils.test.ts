import { describe, expect, it } from 'vitest';
import { getMiddlewareSpanOptions } from '../../src/server/utils';

describe('getMiddlewareSpanOptions', () => {
  it('returns correct span options', () => {
    const options = getMiddlewareSpanOptions('testMiddleware');
    expect(options).toEqual({
      name: 'testMiddleware',
      attributes: {
        'mytracelight.op': 'middleware',
        'mytracelight.origin': 'auto.middleware.tanstackstart',
      },
    });
  });
});
