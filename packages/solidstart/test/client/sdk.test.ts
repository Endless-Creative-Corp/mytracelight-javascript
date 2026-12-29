import { SDK_VERSION } from '@mytracelight/solid';
import * as MyTraceLightSolid from '@mytracelight/solid';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { init as solidStartInit } from '../../src/client';
import { solidRouterBrowserTracingIntegration } from '../../src/client/solidrouter';

const browserInit = vi.spyOn(MyTraceLightSolid, 'init');

describe('Initialize Solid Start SDK', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    MyTraceLightSolid.getCurrentScope().setClient(undefined);
  });

  it('has the correct metadata', () => {
    const client = solidStartInit({
      dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
    });

    const expectedMetadata = {
      _metadata: {
        optionsSetByUser: ['dsn'],
        sdk: {
          name: 'mytracelight.javascript.solidstart',
          packages: [
            { name: 'npm:@mytracelight/solidstart', version: SDK_VERSION },
            { name: 'npm:@mytracelight/solid', version: SDK_VERSION },
          ],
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

describe('release', () => {
  beforeEach(() => {
    MyTraceLightSolid.getCurrentScope().setClient(undefined);
    document.head.innerHTML = '';
    delete MyTraceLightSolid.WINDOW.MYTRACELIGHT_RELEASE;
  });

  it('reads the release from the `<meta>` tag the server adds to the page', () => {
    document.head.innerHTML = '<meta name="mytracelight-release" content="page-release">';

    const client = solidStartInit({ dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337' });

    expect(client?.getOptions().release).toBe('page-release');
  });

  it('prefers the release passed to `init` over the page', () => {
    document.head.innerHTML = '<meta name="mytracelight-release" content="page-release">';

    const client = solidStartInit({
      dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
      release: 'init-release',
    });

    expect(client?.getOptions().release).toBe('init-release');
  });

  it('keeps the release injected into the bundle when the page has none', () => {
    MyTraceLightSolid.WINDOW.MYTRACELIGHT_RELEASE = { id: 'injected-release' };

    const client = solidStartInit({ dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337' });

    expect(client?.getOptions().release).toBe('injected-release');
  });
});

describe('browserTracingIntegration', () => {
  beforeEach(() => {
    MyTraceLightSolid.getCurrentScope().setClient(undefined);
  });

  it('adds the `browserTracingIntegration` when `__MYTRACELIGHT_TRACING__` is not set', () => {
    const client = solidStartInit({
      dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
    });

    const browserTracingIntegration = client
      ?.getOptions()
      .integrations.find(integration => integration.name === 'BrowserTracing');
    expect(browserTracingIntegration).toBeDefined();
    // @ts-expect-error Non public field
    expect(browserTracingIntegration!.isDefaultInstance).toEqual(true);
  });

  it("doesn't add the `browserTracingIntegration` if `__MYTRACELIGHT_TRACING__` is false", () => {
    // @ts-expect-error Test setup for build-time flag
    globalThis.__MYTRACELIGHT_TRACING__ = false;

    const client = solidStartInit({
      dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
    });

    const browserTracingIntegration = client
      ?.getOptions()
      .integrations.find(integration => integration.name === 'BrowserTracing');
    expect(browserTracingIntegration).toBeUndefined();

    // @ts-expect-error Test setup for build-time flag
    delete globalThis.__MYTRACELIGHT_TRACING__;
  });

  it("doesn't add the default `browserTracingIntegration` if `solidBrowserTracingIntegration` was already passed in", () => {
    const client = solidStartInit({
      integrations: [solidRouterBrowserTracingIntegration()],
      dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
    });

    const browserTracingIntegration = client
      ?.getOptions()
      .integrations.find(integration => integration.name === 'BrowserTracing');
    expect(browserTracingIntegration).toBeDefined();
    // @ts-expect-error Non public field
    expect(browserTracingIntegration!.isDefaultInstance).toBeUndefined();
  });
});
