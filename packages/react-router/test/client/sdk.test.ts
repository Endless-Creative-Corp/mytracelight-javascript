import * as MyTraceLightBrowser from '@mytracelight/browser';
import { SDK_VERSION } from '@mytracelight/browser';
import * as MyTraceLightCore from '@mytracelight/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { init as reactRouterInit } from '../../src/client';

const browserInit = vi.spyOn(MyTraceLightBrowser, 'init');
const setTag = vi.spyOn(MyTraceLightCore, 'setTag');
const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {});

describe('React Router client SDK', () => {
  describe('init', () => {
    afterEach(() => {
      vi.clearAllMocks();

      MyTraceLightCore.getMainCarrier().__MYTRACELIGHT__ = undefined;
    });

    it('adds React Router metadata to the SDK options', () => {
      expect(browserInit).not.toHaveBeenCalled();

      reactRouterInit({});

      const expectedMetadata = {
        _metadata: {
          optionsSetByUser: [],
          sdk: {
            name: 'mytracelight.javascript.react-router',
            version: SDK_VERSION,
            packages: [
              { name: 'npm:@mytracelight/react-router', version: SDK_VERSION },
              { name: 'npm:@mytracelight/browser', version: SDK_VERSION },
            ],
            settings: {
              infer_ip: 'auto',
            },
          },
        },
      };

      expect(browserInit).toHaveBeenCalledTimes(1);
      expect(browserInit).toHaveBeenCalledWith(expect.objectContaining(expectedMetadata));
    });

    it("serves the managed tunnel under the app's `basename`, unless the user set a base path", () => {
      vi.stubGlobal('__reactRouterContext', { basename: '/app/' });

      reactRouterInit({ tunnel: true });
      expect(browserInit).toHaveBeenLastCalledWith(expect.objectContaining({ tunnel: { basePath: '/app' } }));

      reactRouterInit({ tunnel: { basePath: '/custom' } });
      expect(browserInit).toHaveBeenLastCalledWith(expect.objectContaining({ tunnel: { basePath: '/custom' } }));

      vi.unstubAllGlobals();
    });

    it('returns client from init', () => {
      expect(reactRouterInit({})).not.toBeUndefined();
    });

    it('sets the runtime tag to browser', () => {
      reactRouterInit({});
      expect(setTag).toHaveBeenCalledWith('runtime', 'browser');
    });

    it('warns if BrowserTracing integration is present', () => {
      reactRouterInit({
        integrations: [{ name: 'BrowserTracing' }],
      });

      expect(consoleWarn).toHaveBeenCalledWith(
        'browserTracingIntegration is not fully compatible with @mytracelight/react-router. Please use reactRouterTracingIntegration instead.',
      );
    });

    describe('release', () => {
      afterEach(() => {
        document.head.innerHTML = '';
        vi.unstubAllGlobals();
      });

      it('uses the release that the server put in the page', () => {
        document.head.innerHTML = '<meta name="mytracelight-release" content="page-release">';

        const client = reactRouterInit({});

        expect(client?.getOptions().release).toBe('page-release');
      });

      it('prefers a release passed to init over the one in the page', () => {
        document.head.innerHTML = '<meta name="mytracelight-release" content="page-release">';

        const client = reactRouterInit({ release: 'init-release' });

        expect(client?.getOptions().release).toBe('init-release');
      });

      it('falls back to the build-time release when the page has none', () => {
        vi.stubGlobal('MYTRACELIGHT_RELEASE', { id: 'build-release' });

        const client = reactRouterInit({});

        expect(client?.getOptions().release).toBe('build-release');
      });
    });
  });
});
