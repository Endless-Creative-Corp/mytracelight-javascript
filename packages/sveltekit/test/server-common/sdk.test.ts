import { getMainCarrier } from '@mytracelight/core';
import type { NodeClient } from '@mytracelight/node';
import * as MyTraceLightNode from '@mytracelight/node';
import { getClient, SDK_VERSION } from '@mytracelight/node';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { init } from '../../src/server/sdk';

const nodeInit = vi.spyOn(MyTraceLightNode, 'init');

describe('MyTraceLight server SDK', () => {
  describe('init', () => {
    afterEach(() => {
      vi.clearAllMocks();

      getMainCarrier().__MYTRACELIGHT__ = undefined;
    });

    it('adds SvelteKit metadata to the SDK options', () => {
      expect(nodeInit).not.toHaveBeenCalled();

      init({});

      expect(nodeInit).toHaveBeenCalledTimes(1);
      expect(nodeInit).toHaveBeenCalledWith(
        expect.objectContaining({
          _metadata: {
            optionsSetByUser: [],
            sdk: {
              name: 'mytracelight.javascript.sveltekit',
              version: SDK_VERSION,
              packages: [
                { name: 'npm:@mytracelight/sveltekit', version: SDK_VERSION },
                { name: 'npm:@mytracelight/node', version: SDK_VERSION },
              ],
            },
          },
        }),
      );
    });

    it('adds rewriteFramesIntegration by default', () => {
      init({
        dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
      });

      const rewriteFramesIntegration = getClient<NodeClient>()?.getIntegrationByName('RewriteFrames');
      expect(rewriteFramesIntegration).toBeDefined();
    });

    it('returns client from init', () => {
      expect(init({})).not.toBeUndefined();
    });
  });
});
