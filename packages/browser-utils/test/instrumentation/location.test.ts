import { describe, it, expect, beforeEach, vi } from 'vitest';

import { getAbsoluteUrl } from '../../src/instrumentation/location';

describe('getAbsoluteUrl', () => {
  beforeEach(() => {
    vi.stubGlobal('location', {
      origin: 'https://mytracelight.my.id',
    });
  });

  it('returns the absolute URL when handed a relative URL', () => {
    expect(getAbsoluteUrl('/foo')).toBe('https://mytracelight.my.id/foo');
  });

  it('returns the original URL when handed a full URL', () => {
    expect(getAbsoluteUrl('https://santry.io/foo')).toBe('https://santry.io/foo');
  });

  it('returns query params', () => {
    expect(getAbsoluteUrl('/foo?bar=baz')).toBe('https://mytracelight.my.id/foo?bar=baz');
  });

  it('returns fragments', () => {
    expect(getAbsoluteUrl('/foo#bar')).toBe('https://mytracelight.my.id/foo#bar');
  });

  it.each([
    ['//foo/bar', 'https://mytracelight.my.id//foo/bar'],
    ['//foo/bar?x=1#h', 'https://mytracelight.my.id//foo/bar?x=1#h'],
  ])('keeps the current origin for a path starting with `//` (%s)', (path, expected) => {
    expect(getAbsoluteUrl(path)).toBe(expected);
  });
});
