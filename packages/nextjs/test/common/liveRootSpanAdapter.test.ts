import { MYTRACELIGHT_SEGMENT_NAME_SOURCE, MYTRACELIGHT_OP } from '@mytracelight/conventions/attributes';
import { MyTraceLightSpan, spanToStaticSpanJSON } from '@mytracelight/core';
import { describe, expect, it } from 'vitest';
import { createLiveRootSpanAdapter } from '../../src/common/utils/liveRootSpanAdapter';

describe('createLiveRootSpanAdapter', () => {
  it('exposes the live span attributes, name and op', () => {
    const span = new MyTraceLightSpan({ name: 'original', attributes: { foo: 'bar' } });
    const adapter = createLiveRootSpanAdapter(span);

    expect(adapter.getName()).toBe('original');
    expect(adapter.attributes.foo).toBe('bar');

    adapter.setOp('http.server');
    expect(spanToStaticSpanJSON(span).data[MYTRACELIGHT_OP]).toBe('http.server');
  });

  it('renames the span without stamping source=custom (preserves an existing source)', () => {
    const span = new MyTraceLightSpan({
      name: 'original',
      attributes: { [MYTRACELIGHT_SEGMENT_NAME_SOURCE]: 'route' },
    });
    const adapter = createLiveRootSpanAdapter(span);

    adapter.setName('GET /users/[id]');

    const json = spanToStaticSpanJSON(span);
    expect(json.description).toBe('GET /users/[id]');
    // `span.updateName` would normally set source to `custom`; the adapter must keep `route`.
    expect(json.data[MYTRACELIGHT_SEGMENT_NAME_SOURCE]).toBe('route');
  });

  it('does not introduce a source when the span has none', () => {
    const span = new MyTraceLightSpan({ name: 'original' });
    const adapter = createLiveRootSpanAdapter(span);

    adapter.setName('GET /users');

    const json = spanToStaticSpanJSON(span);
    expect(json.description).toBe('GET /users');
    expect(json.data[MYTRACELIGHT_SEGMENT_NAME_SOURCE]).toBeUndefined();
  });
});
