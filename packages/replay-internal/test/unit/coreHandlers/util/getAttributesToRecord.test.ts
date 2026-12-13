import { expect, it } from 'vitest';
import { getAttributesToRecord } from '../../../../src/coreHandlers/util/getAttributesToRecord';

it('records only included attributes', function () {
  expect(
    getAttributesToRecord({
      id: 'foo',
      class: 'btn btn-primary',
    }),
  ).toEqual({
    id: 'foo',
    class: 'btn btn-primary',
  });

  expect(
    getAttributesToRecord({
      id: 'foo',
      class: 'btn btn-primary',
      tabIndex: 2,
      ariaDescribedBy: 'tooltip-1',
    }),
  ).toEqual({
    id: 'foo',
    class: 'btn btn-primary',
  });

  expect(
    getAttributesToRecord({
      tabIndex: 2,
      ariaDescribedBy: 'tooltip-1',
    }),
  ).toEqual({});
});

it('records data-mytracelight-element as data-mytracelight-component when appropriate', function () {
  expect(
    getAttributesToRecord({
      ['data-mytracelight-component']: 'component',
      ['data-mytracelight-element']: 'element',
    }),
  ).toEqual({
    ['data-mytracelight-component']: 'component',
  });
  expect(
    getAttributesToRecord({
      ['data-mytracelight-element']: 'element',
    }),
  ).toEqual({
    ['data-mytracelight-component']: 'element',
  });
});

it('does not write the data-mytracelight-component fallback back onto the passed attributes', function () {
  // These are rrweb's serialized attributes, shared with events that may not be serialized yet.
  const attributes = { ['data-mytracelight-element']: 'element' };

  getAttributesToRecord(attributes);

  expect(attributes).toEqual({ ['data-mytracelight-element']: 'element' });
});
