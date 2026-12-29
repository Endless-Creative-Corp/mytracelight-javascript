import {
  CLIENT_ADDRESS,
  CLIENT_PORT,
  NETWORK_PEER_ADDRESS,
  NETWORK_PEER_PORT,
  NETWORK_TRANSPORT,
  NETWORK_TYPE,
} from '@mytracelight/conventions/attributes';
import * as MyTraceLightCloudflare from '@mytracelight/cloudflare';
import * as MyTraceLightCore from '@mytracelight/core';
import { dedupeIntegration, SDK_VERSION } from '@mytracelight/core';
import { honoIntegration } from '@mytracelight/server-utils';
import { Hono } from 'hono';
import { beforeEach, describe, expect, it, type Mock, vi } from 'vitest';
import { mytracelight, type HonoCloudflareOptions } from '../../src/cloudflare/middleware';
import { LOW_QUALITY_TRANSACTION_PATTERNS } from '../../src/shared/lowQualityTransactionPatterns';
import { requestConnInfoAttributes } from '../shared/requestConnInfoAttributes';

vi.mock('@mytracelight/cloudflare', { spy: true });
vi.mock('@mytracelight/core', async () => {
  const actual = await vi.importActual('@mytracelight/core');
  return {
    ...actual,
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    applySdkMetadata: vi.fn(actual.applySdkMetadata),
  };
});

const withMyTraceLightMock = MyTraceLightCloudflare.withMyTraceLight as Mock;
const applySdkMetadataMock = MyTraceLightCore.applySdkMetadata as Mock;

describe('Hono Cloudflare Middleware', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('mytracelight middleware', () => {
    it('calls applySdkMetadata with "hono" when the options callback is invoked', () => {
      const app = new Hono();
      const options = {
        dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
      };

      mytracelight(app, options);

      const optionsCallback = withMyTraceLightMock.mock.calls[0]?.[0];
      optionsCallback();

      expect(applySdkMetadataMock).toHaveBeenCalledTimes(1);
      expect(applySdkMetadataMock).toHaveBeenCalledWith(
        expect.objectContaining({ ...options, _metadata: expect.objectContaining({ optionsSetByUser: ['dsn'] }) }),
        'hono',
        ['hono', 'cloudflare'],
      );
    });

    it('calls withMyTraceLight with modified options', () => {
      const app = new Hono();
      const options = {
        dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
      };

      mytracelight(app, options);

      expect(withMyTraceLightMock).toHaveBeenCalledTimes(1);
      expect(withMyTraceLightMock).toHaveBeenCalledWith(expect.any(Function), app);

      // Get the options callback and call it
      const optionsCallback = withMyTraceLightMock.mock.calls[0]?.[0];
      expect(optionsCallback).toBeInstanceOf(Function);

      const result = optionsCallback();

      // After applySdkMetadata is called, options should have _metadata.sdk
      expect(result.dsn).toBe('https://public@dsn.ingest.mytracelight.my.id/1337');
      expect(result._metadata?.sdk?.name).toBe('mytracelight.javascript.hono');
      expect(result._metadata?.sdk?.version).toBe(SDK_VERSION);
      expect(result._metadata?.sdk?.packages).toEqual([
        {
          name: 'npm:@mytracelight/hono',
          version: SDK_VERSION,
        },
        {
          name: 'npm:@mytracelight/cloudflare',
          version: SDK_VERSION,
        },
      ]);
    });

    it('preserves all user options', () => {
      const app = new Hono();
      const options = {
        dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
        environment: 'production',
        sampleRate: 0.5,
        tracesSampleRate: 1.0,
        debug: true,
        enableOpenTelemetrySetup: true,
        rpcTracePropagationBindings: ['ORDERS'],
      } satisfies HonoCloudflareOptions;

      mytracelight(app, options);

      const optionsCallback = withMyTraceLightMock.mock.calls[0]?.[0];
      const result = optionsCallback();

      expect(result).toMatchObject({
        dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
        environment: 'production',
        sampleRate: 0.5,
        tracesSampleRate: 1.0,
        debug: true,
        enableOpenTelemetrySetup: true,
        rpcTracePropagationBindings: ['ORDERS'],
      });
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

    it('returns an async middleware handler', async () => {
      const app = new Hono();
      const middleware = mytracelight(app, {});

      expect(middleware.constructor.name).toBe('AsyncFunction');
    });

    describe('ignoreSpans', () => {
      it('adds universal low-quality transaction patterns to ignoreSpans', () => {
        const app = new Hono();
        mytracelight(app, { dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337' });

        const optionsCallback = withMyTraceLightMock.mock.calls[0]?.[0];
        const result = optionsCallback();

        expect(result.ignoreSpans).toEqual(expect.arrayContaining(LOW_QUALITY_TRANSACTION_PATTERNS));
      });

      it('preserves user-supplied ignoreSpans and appends defaults', () => {
        const app = new Hono();
        const userPattern = /^GET \/health$/;
        mytracelight(app, {
          dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
          ignoreSpans: [userPattern],
        });

        const optionsCallback = withMyTraceLightMock.mock.calls[0]?.[0];
        const result = optionsCallback();

        expect(result.ignoreSpans[0]).toBe(userPattern);
        expect(result.ignoreSpans).toEqual(expect.arrayContaining(LOW_QUALITY_TRANSACTION_PATTERNS));
      });
    });

    it('removes Hono from the default integrations and from the user integrations', () => {
      mytracelight(new Hono(), {
        dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337',
        integrations: [honoIntegration()],
      });

      const optionsCallback = withMyTraceLightMock.mock.calls[0]?.[0];
      const { integrations } = optionsCallback();
      const dedupe = dedupeIntegration();

      expect(integrations([dedupe, honoIntegration()])).toEqual([dedupe]);
    });

    describe('when options is a function (env callback)', () => {
      it('calls the options function with the env argument passed by withMyTraceLight', () => {
        type Bindings = { MYTRACELIGHT_DSN: string };
        const app = new Hono<{ Bindings: Bindings }>();
        const mockEnv: Bindings = { MYTRACELIGHT_DSN: 'https://public@dsn.ingest.mytracelight.my.id/1337' };
        const optionsFn = vi.fn((env: Bindings) => ({ dsn: env.MYTRACELIGHT_DSN }));

        mytracelight(app, optionsFn);

        const optionsCallback = withMyTraceLightMock.mock.calls[0]?.[0];
        optionsCallback(mockEnv);

        expect(optionsFn).toHaveBeenCalledTimes(1);
        expect(optionsFn).toHaveBeenCalledWith(mockEnv);
      });

      it('uses the return value of the options function as configuration', () => {
        type Bindings = { MYTRACELIGHT_DSN: string };
        const app = new Hono<{ Bindings: Bindings }>();
        const mockEnv: Bindings = { MYTRACELIGHT_DSN: 'https://public@dsn.ingest.mytracelight.my.id/1337' };

        mytracelight(app, (env: Bindings) => ({ dsn: env.MYTRACELIGHT_DSN, environment: 'production' }));

        const optionsCallback = withMyTraceLightMock.mock.calls[0]?.[0];
        const result = optionsCallback(mockEnv);

        expect(result.dsn).toBe('https://public@dsn.ingest.mytracelight.my.id/1337');
        expect(result.environment).toBe('production');
      });

      it('calls applySdkMetadata with the options object returned by the function', () => {
        type Bindings = { MYTRACELIGHT_DSN: string };
        const app = new Hono<{ Bindings: Bindings }>();
        const mockEnv: Bindings = { MYTRACELIGHT_DSN: 'https://public@dsn.ingest.mytracelight.my.id/1337' };
        const returnedOptions = { dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337' };
        const optionsFn = vi.fn(() => returnedOptions);

        mytracelight(app, optionsFn);

        const optionsCallback = withMyTraceLightMock.mock.calls[0]?.[0];
        optionsCallback(mockEnv);

        expect(applySdkMetadataMock).toHaveBeenCalledTimes(1);
        expect(applySdkMetadataMock).toHaveBeenCalledWith(
          expect.objectContaining({
            ...returnedOptions,
            _metadata: expect.objectContaining({ optionsSetByUser: ['dsn'] }),
          }),
          'hono',
          ['hono', 'cloudflare'],
        );
      });
    });
  });
});

describe('Hono Cloudflare Middleware — connection info', () => {
  it('reads the `cf-connecting-ip` header', async () => {
    const middleware = mytracelight(new Hono(), { dsn: 'https://public@dsn.ingest.mytracelight.my.id/1337' });
    const headers = { 'cf-connecting-ip': '203.0.113.5' };

    const attributes = await requestConnInfoAttributes(middleware, { headers });

    expect(attributes[CLIENT_ADDRESS]).toBe('203.0.113.5');
    expect(attributes[NETWORK_PEER_ADDRESS]).toBe('203.0.113.5');
    expect(attributes).not.toHaveProperty(CLIENT_PORT);
    expect(attributes).not.toHaveProperty(NETWORK_PEER_PORT);
    expect(attributes).not.toHaveProperty(NETWORK_TYPE);
    expect(attributes).not.toHaveProperty(NETWORK_TRANSPORT);
  });
});
