import { SDK_VERSION } from '@mytracelight/core';
import * as MyTraceLightNode from '@mytracelight/node';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { init as nestInit } from '../src/sdk';

const nodeInit = vi.spyOn(MyTraceLightNode, 'init');
const PUBLIC_DSN = 'https://username@domain/123';

describe('Initialize Nest SDK', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('has the correct metadata', () => {
    const client = nestInit({
      dsn: PUBLIC_DSN,
    });

    const expectedMetadata = {
      _metadata: {
        optionsSetByUser: ['dsn'],
        sdk: {
          name: 'mytracelight.javascript.nestjs',
          packages: [
            { name: 'npm:@mytracelight/nestjs', version: SDK_VERSION },
            { name: 'npm:@mytracelight/node', version: SDK_VERSION },
          ],
          version: SDK_VERSION,
        },
      },
    };

    expect(client).not.toBeUndefined();
    expect(nodeInit).toHaveBeenCalledTimes(1);
    expect(nodeInit).toHaveBeenLastCalledWith(expect.objectContaining(expectedMetadata));
  });
});
