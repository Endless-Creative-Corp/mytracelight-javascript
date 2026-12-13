import * as MyTraceLightCore from '@mytracelight/core';
import * as MyTraceLightServerUtils from '@mytracelight/server-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { captureErrorHook } from '../../../src/runtime/hooks/captureErrorHook';

vi.mock('@mytracelight/core', async importOriginal => ({ ...(await importOriginal()), getClient: vi.fn() }));
vi.mock('@mytracelight/server-utils', async importOriginal => ({
  ...(await importOriginal()),
  captureNitroRequestError: vi.fn(),
}));

describe('captureErrorHook', () => {
  const error = new Error('Test error');
  const errorContext = { event: { req: { method: 'GET', url: 'http://localhost/test-path' } } };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('captures the error', async () => {
    vi.mocked(MyTraceLightCore.getClient).mockReturnValue({ getOptions: () => ({}) } as MyTraceLightCore.Client);

    await captureErrorHook(error, errorContext as never);

    expect(MyTraceLightServerUtils.captureNitroRequestError).toHaveBeenCalledWith(error, errorContext);
  });

  it('does not capture when enableNitroErrorHandler is false', async () => {
    vi.mocked(MyTraceLightCore.getClient).mockReturnValue({
      getOptions: () => ({ enableNitroErrorHandler: false }),
    } as unknown as MyTraceLightCore.Client);

    await captureErrorHook(error, errorContext as never);

    expect(MyTraceLightServerUtils.captureNitroRequestError).not.toHaveBeenCalled();
  });
});
