import * as NodeSDK from '@mytracelight/node';
import { describe, expect, it, vi } from 'vitest';
import { initCloudflareMyTraceLightHandle, mytracelightHandle } from '../../src/server';

describe('Node handle hooks', () => {
  // dumb test to ensure we continue exporting the request handlers
  it('should export all handlers from the Node SDK entry point', () => {
    expect(mytracelightHandle).toBeDefined();
    expect(initCloudflareMyTraceLightHandle).toBeDefined();
  });

  describe('initCloudflareMyTraceLightHandle', () => {
    it('inits MyTraceLight on the first call but not on subsequent calls', async () => {
      // @ts-expect-error - no need for an actual init call
      vi.spyOn(NodeSDK, 'init').mockImplementationOnce(() => {});

      const handle = initCloudflareMyTraceLightHandle({ dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337' });
      expect(handle).toBeDefined();

      // @ts-expect-error - no need to call with actual params
      await handle({ event: {}, resolve: () => Promise.resolve({}) });

      expect(NodeSDK.init).toHaveBeenCalledTimes(1);

      // @ts-expect-error - no need to call with actual params
      await handle({ event: {}, resolve: () => Promise.resolve({}) });

      expect(NodeSDK.init).toHaveBeenCalledTimes(1);
    });
  });
});
