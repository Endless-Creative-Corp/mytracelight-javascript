import { describe, expect, it } from 'vitest';
import * as attributes from '../src/attributes';

describe('attributes', () => {
  it('maps the MYTRACELIGHT_* constants to mytracelight.* names', () => {
    expect(attributes.MYTRACELIGHT_OP).toBe('mytracelight.op');
    expect(attributes.MYTRACELIGHT_SEGMENT_NAME_SOURCE).toBe('mytracelight.segment.name.source');

    for (const [name, value] of Object.entries(attributes)) {
      if (name.startsWith('MYTRACELIGHT_') && typeof value === 'string') {
        expect(value).toMatch(/^mytracelight\./);
      }
    }
  });
});
