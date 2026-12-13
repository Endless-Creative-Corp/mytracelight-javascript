import { describe, expect, it, vi } from 'vitest';
import * as loaderUtils from '../../src/loader-utils';

vi.mock('../../src/core/mytracelight-cli', () => {
  throw new Error('`loader-utils` must not import the `mytracelight` CLI');
});

describe('loader-utils', () => {
  it('exports the loader helpers without loading the mytracelight CLI', () => {
    expect(loaderUtils.getCodeInjectionPosition).toBeInstanceOf(Function);
  });
});
