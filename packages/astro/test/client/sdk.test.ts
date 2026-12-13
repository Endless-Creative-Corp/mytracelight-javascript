import type { BrowserClient } from '@mytracelight/browser';
import { browserTracingIntegration, getActiveSpan, getClient, SDK_VERSION } from '@mytracelight/browser';
import { getMainCarrier } from '@mytracelight/core';
import * as MyTraceLightBrowser from '@mytracelight/browser';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { init } from '../../src/client/sdk';

const browserInit = vi.spyOn(MyTraceLightBrowser, 'init');

describe('MyTraceLight client SDK', () => {
  describe('init', () => {
    afterEach(() => {
      vi.clearAllMocks();

      getMainCarrier().__MYTRACELIGHT__ = undefined;
    });

    it('adds Astro metadata to the SDK options', () => {
      expect(browserInit).not.toHaveBeenCalled();

      init({});

      expect(browserInit).toHaveBeenCalledTimes(1);
      expect(browserInit).toHaveBeenCalledWith(
        expect.objectContaining({
          _metadata: {
            optionsSetByUser: [],
            sdk: {
              name: 'mytracelight.javascript.astro',
              version: SDK_VERSION,
              packages: [
                { name: 'npm:@mytracelight/astro', version: SDK_VERSION },
                { name: 'npm:@mytracelight/browser', version: SDK_VERSION },
              ],
              settings: {
                infer_ip: 'auto',
              },
            },
          },
        }),
      );
    });

    describe('automatically adds integrations', () => {
      it.each([
        ['tracesSampleRate', { tracesSampleRate: 0 }],
        ['tracesSampler', { tracesSampler: () => 1.0 }],
        ['no tracing option set', {}],
      ])('adds browserTracingIntegration if tracing is enabled via %s', (_, tracingOptions) => {
        init({
          dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
          ...tracingOptions,
        });

        const integrationsToInit = browserInit.mock.calls[0]![0]?.defaultIntegrations;
        const browserTracing = getClient<BrowserClient>()?.getIntegrationByName('BrowserTracing');

        expect(integrationsToInit).toContainEqual(expect.objectContaining({ name: 'BrowserTracing' }));
        expect(browserTracing).toBeDefined();
      });

      it("doesn't add browserTracingIntegration if `__MYTRACELIGHT_TRACING__` is set to false", () => {
        (globalThis as any).__MYTRACELIGHT_TRACING__ = false;

        init({
          dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
          tracesSampleRate: 1,
        });

        const integrationsToInit = browserInit.mock.calls[0]![0]?.defaultIntegrations || [];
        const browserTracing = getClient<BrowserClient>()?.getIntegrationByName('BrowserTracing');

        expect(integrationsToInit).not.toContainEqual(expect.objectContaining({ name: 'BrowserTracing' }));
        expect(browserTracing).toBeUndefined();

        delete (globalThis as any).__MYTRACELIGHT_TRACING__;
      });

      it('Overrides the automatically default browserTracingIntegration instance with a a user-provided browserTracingIntegration instance', () => {
        init({
          dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
          integrations: [
            browserTracingIntegration({ finalTimeout: 10, instrumentNavigation: false, instrumentPageLoad: false }),
          ],
          tracesSampleRate: 1,
        });

        const browserTracing = getClient<BrowserClient>()?.getIntegrationByName('BrowserTracing');
        expect(browserTracing).toBeDefined();

        // no active span means the settings were respected
        expect(getActiveSpan()).toBeUndefined();
      });
    });

    it('passes the Astro route provider unless the user passed one', () => {
      init({ dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337' });
      expect(browserInit).toHaveBeenLastCalledWith(
        expect.objectContaining({ routeProvider: expect.objectContaining({ resolveRoute: expect.any(Function) }) }),
      );

      getMainCarrier().__MYTRACELIGHT__ = undefined;
      const routeProvider = { resolveRoute: () => '/custom', resolveCurrentRoute: () => '/custom' };
      init({ dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337', routeProvider });
      expect(browserInit).toHaveBeenLastCalledWith(expect.objectContaining({ routeProvider }));
    });

    it('returns client from init', () => {
      expect(init({})).not.toBeUndefined();
    });
  });
});
