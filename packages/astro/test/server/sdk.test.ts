import { getMainCarrier } from '@mytracelight/core';
import * as MyTraceLightNode from '@mytracelight/node';
import { SDK_VERSION } from '@mytracelight/node';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { init } from '../../src/server/sdk';

const nodeInit = vi.spyOn(MyTraceLightNode, 'init');

describe('MyTraceLight server SDK', () => {
  describe('init', () => {
    afterEach(() => {
      vi.clearAllMocks();
      vi.unstubAllGlobals();

      getMainCarrier().__MYTRACELIGHT__ = undefined;
    });

    it("doesn't initialize the SDK in the Vercel Edge runtime", () => {
      vi.stubGlobal('EdgeRuntime', 'edge-runtime');

      expect(init({})).toBeUndefined();
      expect(nodeInit).not.toHaveBeenCalled();
    });

    it("doesn't initialize the SDK in Netlify edge functions", () => {
      vi.stubGlobal('Netlify', {});
      vi.stubGlobal('Deno', {});

      expect(init({})).toBeUndefined();
      expect(nodeInit).not.toHaveBeenCalled();
    });

    it('initializes the SDK in Netlify Node functions', () => {
      vi.stubGlobal('Netlify', {});

      init({});

      expect(nodeInit).toHaveBeenCalledTimes(1);
    });

    it('initializes the SDK in Deno', () => {
      vi.stubGlobal('Deno', {});

      init({});

      expect(nodeInit).toHaveBeenCalledTimes(1);
    });

    it('adds Astro metadata to the SDK options', () => {
      expect(nodeInit).not.toHaveBeenCalled();

      init({});

      expect(nodeInit).toHaveBeenCalledTimes(1);
      expect(nodeInit).toHaveBeenCalledWith(
        expect.objectContaining({
          _metadata: {
            optionsSetByUser: [],
            sdk: {
              name: 'mytracelight.javascript.astro',
              version: SDK_VERSION,
              packages: [
                { name: 'npm:@mytracelight/astro', version: SDK_VERSION },
                { name: 'npm:@mytracelight/node', version: SDK_VERSION },
              ],
            },
          },
        }),
      );
    });

    it('returns client from init', () => {
      expect(init({})).not.toBeUndefined();
    });

    it('configures ignoreSpans to drop prerendered http.server spans', () => {
      init({});

      expect(nodeInit).toHaveBeenCalledWith(
        expect.objectContaining({
          ignoreSpans: expect.arrayContaining([
            { op: 'http.server', attributes: { 'mytracelight.origin': 'auto.http.http_server' } },
          ]),
        }),
      );
    });

    it('preserves user-provided ignoreSpans entries', () => {
      init({ ignoreSpans: [/keep-me/] });

      expect(nodeInit).toHaveBeenCalledWith(
        expect.objectContaining({
          ignoreSpans: expect.arrayContaining([/keep-me/]),
        }),
      );
    });
  });
});
