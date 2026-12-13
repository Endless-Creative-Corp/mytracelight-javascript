import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getPrivacyOptions } from '../../../src/util/getPrivacyOptions';

describe('Unit | util | getPrivacyOptions', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('has correct default options', () => {
    expect(
      getPrivacyOptions({
        mask: ['.custom-mask'],
        unmask: ['.custom-unmask'],
        block: ['.custom-block'],
        unblock: ['.custom-unblock'],
        ignore: ['.custom-ignore'],
      }),
    ).toMatchInlineSnapshot(`
      {
        "blockSelector": ".custom-block,.mytracelight-block,[data-mytracelight-block],base,iframe[srcdoc]:not([src])",
        "ignoreSelector": ".custom-ignore,.mytracelight-ignore,[data-mytracelight-ignore],input[type="file"]",
        "maskTextSelector": ".custom-mask,.mytracelight-mask,[data-mytracelight-mask]",
        "unblockSelector": ".custom-unblock",
        "unmaskTextSelector": ".custom-unmask",
      }
    `);
  });
});
