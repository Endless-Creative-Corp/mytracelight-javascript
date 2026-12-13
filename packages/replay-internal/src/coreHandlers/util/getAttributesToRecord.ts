// Note that these are the serialized attributes and not attributes directly on
// the DOM Node. Attributes we are interested in:
const ATTRIBUTES_TO_RECORD = new Set([
  'id',
  'class',
  'aria-label',
  'role',
  'name',
  'alt',
  'title',
  'data-test-id',
  'data-testid',
  'disabled',
  'aria-disabled',
  'data-mytracelight-component',
]);

/**
 * Attributes that can end up in a click breadcrumb. This is `ATTRIBUTES_TO_RECORD` plus
 * `data-mytracelight-element`, which is not recorded itself but is used as a fallback for
 * `data-mytracelight-component`.
 */
export const BREADCRUMB_RELEVANT_ATTRIBUTES = new Set([...ATTRIBUTES_TO_RECORD, 'data-mytracelight-element']);

/**
 * Inclusion list of attributes that we want to record from the DOM element
 */
export function getAttributesToRecord(attributes: Record<string, unknown>): Record<string, unknown> {
  const obj: Record<string, unknown> = {};

  for (const key in attributes) {
    if (ATTRIBUTES_TO_RECORD.has(key)) {
      let normalizedKey = key;

      if (key === 'data-testid' || key === 'data-test-id') {
        normalizedKey = 'testId';
      }

      obj[normalizedKey] = attributes[key];
    }
  }

  // `attributes` is the serialized node held by rrweb's mirror, which is the same object that was
  // emitted in an earlier `adds` payload, so this fallback must not be written back onto it.
  if (!obj['data-mytracelight-component'] && attributes['data-mytracelight-element']) {
    obj['data-mytracelight-component'] = attributes['data-mytracelight-element'];
  }

  return obj;
}
