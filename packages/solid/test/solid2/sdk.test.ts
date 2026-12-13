import { SDK_VERSION } from '@mytracelight/browser';
import * as MyTraceLightBrowser from '@mytracelight/browser';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { init } from '../../src/solid2/client';

const browserInit = vi.spyOn(MyTraceLightBrowser, 'init');

describe('init', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('sets the SDK metadata', () => {
    init({ dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337' });

    expect(browserInit).toHaveBeenCalledTimes(1);
    expect(browserInit).toHaveBeenLastCalledWith(
      expect.objectContaining({
        _metadata: {
          sdk: {
            name: 'mytracelight.javascript.solid',
            packages: [{ name: 'npm:@mytracelight/solid', version: SDK_VERSION }],
            version: SDK_VERSION,
            settings: { infer_ip: 'auto' },
          },
        },
      }),
    );
  });

  it('adds solidErrorsIntegration to the default integrations', () => {
    init({ dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337' });

    expect(browserInit).toHaveBeenLastCalledWith(
      expect.objectContaining({
        defaultIntegrations: expect.arrayContaining([expect.objectContaining({ name: 'SolidErrors' })]),
      }),
    );
  });
});
