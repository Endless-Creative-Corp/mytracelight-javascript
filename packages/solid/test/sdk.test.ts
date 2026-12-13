import { SDK_VERSION } from '@mytracelight/browser';
import * as MyTraceLightBrowser from '@mytracelight/browser';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { init as solidInit } from '../src/sdk';

const browserInit = vi.spyOn(MyTraceLightBrowser, 'init');

describe('Initialize Solid SDK', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('has the correct metadata', () => {
    const client = solidInit({
      dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
    });

    const expectedMetadata = {
      _metadata: {
        optionsSetByUser: ['dsn'],
        sdk: {
          name: 'mytracelight.javascript.solid',
          packages: [{ name: 'npm:@mytracelight/solid', version: SDK_VERSION }],
          version: SDK_VERSION,
          settings: {
            infer_ip: 'auto',
          },
        },
      },
    };

    expect(client).not.toBeUndefined();
    expect(browserInit).toHaveBeenCalledTimes(1);
    expect(browserInit).toHaveBeenLastCalledWith(expect.objectContaining(expectedMetadata));
  });
});
