import {
  CLIENT_ADDRESS,
  CLIENT_PORT,
  NETWORK_PEER_ADDRESS,
  NETWORK_PEER_PORT,
  NETWORK_TRANSPORT,
  NETWORK_TYPE,
} from '@mytracelight/conventions/attributes';
import * as MyTraceLightCore from '@mytracelight/core';
import { SDK_VERSION } from '@mytracelight/core';
import { Hono } from 'hono';
import { beforeEach, describe, expect, it, type Mock, vi } from 'vitest';
import { mytracelight, type HonoDenoOptions } from '../../src/deno/middleware';
import { init } from '../../src/deno/sdk';
import { LOW_QUALITY_TRANSACTION_PATTERNS } from '../../src/shared/lowQualityTransactionPatterns';
import { requestConnInfoAttributes } from '../shared/requestConnInfoAttributes';

vi.mock('@mytracelight/deno', () => ({
  init: vi.fn(),
}));

// eslint-disable-next-line @typescript-eslint/consistent-type-imports
const { init: initDenoMock } = await vi.importMock<typeof import('@mytracelight/deno')>('@mytracelight/deno');

vi.mock('@mytracelight/core', async () => {
  const actual = await vi.importActual('@mytracelight/core');
  return {
    ...actual,
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    applySdkMetadata: vi.fn(actual.applySdkMetadata),
    getClient: vi.fn(() => undefined),
    // Pass-through so console.warn calls inside consoleSandbox are observable in tests
    consoleSandbox: vi.fn((cb: () => unknown) => cb()),
  };
});

const applySdkMetadataMock = MyTraceLightCore.applySdkMetadata as Mock;
const getClientMock = MyTraceLightCore.getClient as Mock;

describe('Hono Deno Middleware', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('mytracelight middleware', () => {
    it('accepts Hono with custom env types without requiring a cast', () => {
      type CustomEnv = { Bindings: { DATABASE_URL: string }; Variables: { userId: string } };
      const app = new Hono<CustomEnv>();

      const middleware = mytracelight(app, { dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337' });

      expect(typeof middleware).toBe('function');
      expect(middleware).toHaveLength(2);
    });

    it('calls applySdkMetadata with "hono" and "deno"', () => {
      const app = new Hono();
      const options = {
        dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
      };

      mytracelight(app, options);

      expect(applySdkMetadataMock).toHaveBeenCalledTimes(1);
      expect(applySdkMetadataMock).toHaveBeenCalledWith(options, 'hono', ['hono', 'deno']);
    });

    it('calls init from @mytracelight/deno when no client exists yet', () => {
      getClientMock.mockReturnValue(undefined);
      const app = new Hono();
      const options = {
        dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
      };

      mytracelight(app, options);

      expect(initDenoMock).toHaveBeenCalledTimes(1);
      expect(initDenoMock).toHaveBeenCalledWith(
        expect.objectContaining({
          dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
        }),
      );
    });

    it('sets SDK metadata before calling Deno init', () => {
      const app = new Hono();
      const options = {
        dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
      };

      mytracelight(app, options);

      const applySdkMetadataCallOrder = applySdkMetadataMock.mock.invocationCallOrder[0];
      const initDenoCallOrder = (initDenoMock as Mock).mock.invocationCallOrder[0];

      expect(applySdkMetadataCallOrder).toBeLessThan(initDenoCallOrder as number);
    });

    it('preserves all user options', () => {
      const app = new Hono();
      const options = {
        dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
        environment: 'production',
        sampleRate: 0.5,
        tracesSampleRate: 1.0,
        debug: true,
        enableOpenTelemetrySetup: false,
      } satisfies HonoDenoOptions;

      mytracelight(app, options);

      expect(initDenoMock).toHaveBeenCalledWith(
        expect.objectContaining({
          dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
          environment: 'production',
          sampleRate: 0.5,
          tracesSampleRate: 1.0,
          debug: true,
          enableOpenTelemetrySetup: false,
        }),
      );
    });

    it('returns a middleware handler function', () => {
      const app = new Hono();
      const options = {
        dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
      };

      const middleware = mytracelight(app, options);

      expect(middleware).toBeDefined();
      expect(typeof middleware).toBe('function');
      expect(middleware).toHaveLength(2); // Hono middleware takes (context, next)
    });

    it('returns an async middleware handler', () => {
      const app = new Hono();
      const middleware = mytracelight(app, {});

      expect(middleware.constructor.name).toBe('AsyncFunction');
    });

    it('passes an integrations function to initDeno (never a raw array)', () => {
      const app = new Hono();
      mytracelight(app, { dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337' });

      const callArgs = (initDenoMock as Mock).mock.calls[0]?.[0];
      expect(typeof callArgs.integrations).toBe('function');
    });

    it('includes hono SDK metadata', () => {
      const app = new Hono();
      const options = {
        dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
      };

      mytracelight(app, options);

      expect(initDenoMock).toHaveBeenCalledWith(
        expect.objectContaining({
          _metadata: expect.objectContaining({
            sdk: expect.objectContaining({
              name: 'mytracelight.javascript.hono',
              version: SDK_VERSION,
              packages: [
                { name: 'npm:@mytracelight/hono', version: SDK_VERSION },
                { name: 'npm:@mytracelight/deno', version: SDK_VERSION },
              ],
            }),
          }),
        }),
      );
    });
  });

  describe('double-init guard', () => {
    it('does not re-initialize when MyTraceLight is already initialized', () => {
      const fakeClient = { getOptions: () => ({}) };
      getClientMock.mockReturnValue(fakeClient as unknown as MyTraceLightCore.Client);

      const app = new Hono();
      mytracelight(app, { dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337' });

      expect(initDenoMock).not.toHaveBeenCalled();
    });

    it('returns the existing client when MyTraceLight is already initialized', () => {
      const fakeClient = { getOptions: () => ({}) };
      getClientMock.mockReturnValue(fakeClient as unknown as MyTraceLightCore.Client);

      expect(init({ dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337' })).toBe(fakeClient);
      expect(initDenoMock).not.toHaveBeenCalled();
    });

    it('emits a console.warn directing to remove the duplicate init call when MyTraceLight is already initialized', () => {
      const warnSpy = vi.spyOn(console, 'warn');
      const fakeClient = { getOptions: () => ({}) };
      getClientMock.mockReturnValue(fakeClient as unknown as MyTraceLightCore.Client);

      const app = new Hono();
      mytracelight(app, { dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337' });

      expect(warnSpy).toHaveBeenCalledTimes(1);
      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('MyTraceLight is already initialized'));
      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('Remove the `MyTraceLight.init()` call'));
    });

    it('does not emit a console.warn when no client exists yet', () => {
      const warnSpy = vi.spyOn(console, 'warn');
      getClientMock.mockReturnValue(undefined);

      const app = new Hono();
      mytracelight(app, { dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337' });

      expect(warnSpy).not.toHaveBeenCalled();
    });

    it('always calls init regardless of whether a client already exists', () => {
      getClientMock.mockReturnValue(undefined);

      init({ dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337' });

      expect(initDenoMock).toHaveBeenCalledTimes(1);
    });
  });

  describe('ignoreSpans (low-quality transaction filtering)', () => {
    it('adds default low-quality transaction patterns to ignoreSpans', () => {
      const app = new Hono();
      mytracelight(app, { dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337' });

      const callArgs = (initDenoMock as Mock).mock.calls[0]?.[0];
      expect(callArgs.ignoreSpans).toEqual(expect.arrayContaining(LOW_QUALITY_TRANSACTION_PATTERNS));
    });

    it('preserves user-supplied ignoreSpans and appends defaults', () => {
      const app = new Hono();
      const userPattern = /^GET \/health$/;
      mytracelight(app, {
        dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
        ignoreSpans: [userPattern],
      });

      const callArgs = (initDenoMock as Mock).mock.calls[0]?.[0];
      expect(callArgs.ignoreSpans[0]).toBe(userPattern);
      expect(callArgs.ignoreSpans).toEqual(expect.arrayContaining(LOW_QUALITY_TRANSACTION_PATTERNS));
    });

    it('handles undefined ignoreSpans gracefully', () => {
      const app = new Hono();
      mytracelight(app, { dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337' });

      const callArgs = (initDenoMock as Mock).mock.calls[0]?.[0];
      expect(callArgs.ignoreSpans).toHaveLength(LOW_QUALITY_TRANSACTION_PATTERNS.length);
    });
  });
});

describe('Hono Deno Middleware — connection info', () => {
  it('reads the `remoteAddr` of the serve handler info', async () => {
    const middleware = mytracelight(new Hono(), { dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337' });
    // `Deno.serve` passes the `ServeHandlerInfo` to `app.fetch` as `env`.
    const env = { remoteAddr: { hostname: '127.0.0.1', port: 54321, transport: 'tcp' } };

    const attributes = await requestConnInfoAttributes(middleware, { env });

    expect(attributes[CLIENT_ADDRESS]).toBe('127.0.0.1');
    expect(attributes[CLIENT_PORT]).toBe(54321);
    expect(attributes[NETWORK_PEER_ADDRESS]).toBe('127.0.0.1');
    expect(attributes[NETWORK_PEER_PORT]).toBe(54321);
    expect(attributes[NETWORK_TRANSPORT]).toBe('tcp');
    expect(attributes).not.toHaveProperty(NETWORK_TYPE);
  });
});
