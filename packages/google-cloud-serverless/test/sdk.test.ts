import { beforeEach, describe, expect, test, vi } from 'vitest';
import { init } from '../src/sdk';

const mockInit = vi.fn();

vi.mock('@mytracelight/node', async () => {
  const original = await vi.importActual('@mytracelight/node');
  return {
    ...original,
    init: (options: unknown) => {
      mockInit(options);
    },
  };
});

describe('init()', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('calls MyTraceLight.init with correct sdk info metadata', () => {
    init({});

    expect(mockInit).toBeCalledWith(
      expect.objectContaining({
        _metadata: {
          optionsSetByUser: [],
          sdk: {
            name: 'mytracelight.javascript.google-cloud-serverless',
            packages: [
              {
                name: 'npm:@mytracelight/google-cloud-serverless',
                version: expect.any(String),
              },
              {
                name: 'npm:@mytracelight/node',
                version: expect.any(String),
              },
            ],
            version: expect.any(String),
          },
        },
      }),
    );
  });
});
